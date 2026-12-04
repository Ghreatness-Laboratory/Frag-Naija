import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { ensureWallet } from '@/features/wagers/server';
import { ensureUserProfile } from '@/features/userProfile.server';
import { noStoreFetch } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
const PKCE_VERIFIER_COOKIE = 'frag-naija-oauth-code-verifier';

function safeNextPath(value) {
  if (!value || typeof value !== 'string') return '/';
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
  try {
    const parsed = new URL(value, 'http://localhost');
    if (parsed.origin !== 'http://localhost') return '/';
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/';
  }
}

function getRequestOrigin(request, requestUrl) {
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  if (forwardedHost && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(forwardedHost)) {
    const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const proto = forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : requestUrl.protocol.replace(':', '') || 'https';
    return `${proto}://${forwardedHost}`;
  }
  return requestUrl.origin || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
}

function noStoreRedirect(url) {
  const response = NextResponse.redirect(url);
  response.headers.set('Cache-Control', 'no-store, max-age=0, must-revalidate');
  response.headers.set('CDN-Cache-Control', 'no-store');
  response.headers.set('Vercel-CDN-Cache-Control', 'no-store');
  return response;
}

function decodeCookieSafely(value) {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Completes the OAuth PKCE flow and stores the session token used by getCurrentUser(). */
export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const error = requestUrl.searchParams.get('error');
  const nextPath = safeNextPath(requestUrl.searchParams.get('next'));
  const origin = getRequestOrigin(request, requestUrl);

  if (error || !code) {
    return noStoreRedirect(
      `${origin}/login?error=${encodeURIComponent(error || 'missing_code')}&next=${encodeURIComponent(nextPath)}`
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return noStoreRedirect(`${origin}/login?error=auth_not_configured&next=${encodeURIComponent(nextPath)}`);
  }

  const verifierCookie = request.cookies.get(PKCE_VERIFIER_COOKIE)?.value;
  const pkceVerifier = decodeCookieSafely(verifierCookie);
  const supabase = createClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      global: {
        fetch: noStoreFetch,
      },
      auth: {
        flowType: 'pkce',
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
        storage: {
          getItem: (key) => key.endsWith('-code-verifier') ? pkceVerifier ?? null : null,
          setItem: () => {},
          removeItem: () => {},
        },
      },
    }
  );

  const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError || !data?.session) {
    console.error('OAuth exchange error:', exchangeError?.message);
    return noStoreRedirect(`${origin}/login?error=oauth_failed&next=${encodeURIComponent(nextPath)}`);
  }

  const user = data.session.user;

  if (!user.user_metadata?.username && user.user_metadata?.full_name) {
    try {
      await supabase.auth.updateUser({
        data: { username: user.user_metadata.full_name.split(' ')[0] },
      });
    } catch {}
  }

  try {
    const fullName = String(user.user_metadata?.full_name ?? '').trim();
    const [firstName, ...restNames] = fullName ? fullName.split(/\s+/) : [];
    await ensureUserProfile(user.id, {
      username: user.user_metadata?.username || firstName || user.email?.split('@')[0],
      first_name: user.user_metadata?.first_name ?? firstName,
      last_name: user.user_metadata?.last_name ?? (restNames.length ? restNames.join(' ') : undefined),
    });
  } catch (profileErr) {
    console.error('OAuth profile initialization failed:', { userId: user.id, message: profileErr?.message });
  }

  try {
    await ensureWallet(user.id, { signupBonusEligible: true });
  } catch (walletErr) {
    console.error('OAuth wallet initialization failed:', { userId: user.id, message: walletErr?.message });
  }

  const response = noStoreRedirect(new URL(nextPath, origin));
  response.cookies.set('sb-access-token', data.session.access_token, {
    httpOnly: true,
    secure: origin.startsWith('https://'),
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });
  response.cookies.set(PKCE_VERIFIER_COOKIE, '', {
    maxAge: 0,
    path: '/',
  });

  return response;
}

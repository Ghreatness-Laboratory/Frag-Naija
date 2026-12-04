import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createWallet } from '@/features/wagers/server';
import { noStoreFetch } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
const PKCE_VERIFIER_COOKIE = 'frag-naija-oauth-code-verifier';

/** Completes the OAuth PKCE flow and stores the session token used by getCurrentUser(). */
export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const error = requestUrl.searchParams.get('error');
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || requestUrl.origin;

  if (error || !code) {
    return NextResponse.redirect(`${siteUrl}/login?error=${error || 'missing_code'}`);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.redirect(`${siteUrl}/login?error=supabase_not_configured`);
  }

  const verifierCookie = request.cookies.get(PKCE_VERIFIER_COOKIE)?.value;
  const pkceVerifier = verifierCookie ? decodeURIComponent(verifierCookie) : null;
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
    return NextResponse.redirect(`${siteUrl}/login?error=oauth_failed`);
  }

  const user = data.session.user;

  if (!user.user_metadata?.username && user.user_metadata?.full_name) {
    await supabase.auth.updateUser({
      data: { username: user.user_metadata.full_name.split(' ')[0] },
    });
  }

  try { await createWallet(user.id, { signupBonusEligible: true }); } catch {}

  const response = NextResponse.redirect(`${siteUrl}/`);
  response.cookies.set('sb-access-token', data.session.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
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

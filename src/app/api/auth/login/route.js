import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { noStoreFetch, NO_STORE_HEADERS } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'email and password are required' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: 'Authentication is not configured (missing Supabase env vars).' }, { status: 503, headers: NO_STORE_HEADERS });
    }

    // Create client inside handler so build-time static analysis doesn't throw
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { fetch: noStoreFetch },
    });

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 401, headers: NO_STORE_HEADERS });
    }

    // Check for enrolled 2FA factors
    const { supabaseAdmin } = await import('@/features/shared/server/supabaseAdmin');
    const { data: mfaData } = await supabaseAdmin.auth.admin.mfa.listFactors({ userId: data.user.id });
    const factors = (mfaData?.totp ?? []).filter(f => f.status === 'verified');
    const totp_enabled = factors.length > 0;

    const response = NextResponse.json({
      user:         data.user,
      access_token: data.session.access_token,
      totp_enabled,
      factors,
    }, { headers: NO_STORE_HEADERS });

    // Set session cookie for SSR (7-day expiry)
    response.cookies.set('sb-access-token', data.session.access_token, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge:   60 * 60 * 24 * 7,
      path:     '/',
    });

    return response;
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';
import { noStoreFetch, NO_STORE_HEADERS } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  try {
    const { factorId, code } = await request.json();
    if (!factorId || !code) {
      return NextResponse.json({ error: 'factorId and code are required' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const cookieStore = cookies();
    const token = cookieStore.get('sb-access-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: 'Authentication is not configured.' }, { status: 503, headers: NO_STORE_HEADERS });
    }

    // Use user-scoped client so MFA challenge runs as the user
    const supabase = createClient(
      supabaseUrl,
      supabaseAnonKey,
      { global: { fetch: noStoreFetch, headers: { Authorization: `Bearer ${token}` } } }
    );

    const { data: challengeData, error: challengeError } =
      await supabase.auth.mfa.challenge({ factorId });
    if (challengeError) return NextResponse.json({ error: challengeError.message }, { status: 400, headers: NO_STORE_HEADERS });

    const { data, error } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challengeData.id,
      code,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400, headers: NO_STORE_HEADERS });

    // Refresh session token after MFA verification
    const response = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
    if (data?.session?.access_token) {
      response.cookies.set('sb-access-token', data.session.access_token, {
        httpOnly: true,
        secure:   process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge:   60 * 60 * 24 * 7,
        path:     '/',
      });
    }

    return response;
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';
import { noStoreFetch, NO_STORE_HEADERS } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST() {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('sb-access-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: 'Authentication is not configured.' }, { status: 503, headers: NO_STORE_HEADERS });
    }

    const supabase = createClient(
      supabaseUrl,
      supabaseAnonKey,
      { global: { fetch: noStoreFetch, headers: { Authorization: `Bearer ${token}` } } }
    );

    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      issuer: 'FragNaija',
      friendlyName: 'authenticator',
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 400, headers: NO_STORE_HEADERS });

    return NextResponse.json({
      factorId: data.id,
      qrCode:   data.totp.qr_code,
      secret:   data.totp.secret,
      uri:      data.totp.uri,
    }, { headers: NO_STORE_HEADERS });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

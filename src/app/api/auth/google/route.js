import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { noStoreFetch } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.redirect(`${siteUrl}/login?error=supabase_not_configured`);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { fetch: noStoreFetch },
  });

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${siteUrl}/auth/callback`,
      queryParams: { access_type: 'offline', prompt: 'consent' },
    },
  });

  if (error || !data?.url) {
    return NextResponse.redirect(`${siteUrl}/login?error=oauth_init_failed`);
  }

  return NextResponse.redirect(data.url);
}

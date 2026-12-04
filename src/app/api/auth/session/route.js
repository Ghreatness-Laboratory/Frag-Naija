import { ensureWallet } from '@/features/wagers/server';
import { supabaseAdmin } from '@/features/shared/server/supabaseAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  try {
    const { access_token } = await request.json();
    if (!access_token) return noStoreJson({ error: 'No token' }, { status: 400 });

    // Verify the token is valid
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(access_token);
    if (error || !user) return noStoreJson({ error: 'Invalid token' }, { status: 401 });

    // Ensure wallet exists for OAuth users
    try { await ensureWallet(user.id, { signupBonusEligible: true }); } catch {}

    const response = noStoreJson({ ok: true });
    response.cookies.set('sb-access-token', access_token, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge:   60 * 60 * 24 * 7,
      path:     '/',
    });

    return response;
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

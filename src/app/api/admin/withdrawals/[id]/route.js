import { checkAdmin } from '@/lib/checkAdmin';
import { adminUpdateWithdrawal } from '@/features/withdrawals/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function PATCH(request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const { action, note } = await request.json();

    if (!action) {
      return noStoreJson({ error: 'action is required' }, { status: 400 });
    }

    const result = await adminUpdateWithdrawal(params.id, { action, note, adminId: 'admin' });
    return noStoreJson(result);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 400 });
  }
}

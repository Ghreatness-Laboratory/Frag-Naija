import { getCurrentUser } from '@/features/auth/server';
import { cancelWithdrawal } from '@/features/withdrawals/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
    }

    const result = await cancelWithdrawal(user.id, params.id);
    return noStoreJson(result);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 400 });
  }
}

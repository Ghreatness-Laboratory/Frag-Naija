import { getCurrentUser } from '@/features/auth/server';
import { getUserWithdrawals, submitWithdrawal } from '@/features/withdrawals/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
    }

    const withdrawals = await getUserWithdrawals(user.id);
    return noStoreJson(withdrawals);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
    }

    const { amount } = await request.json();

    if (!amount || Number(amount) <= 0) {
      return noStoreJson({ error: 'A valid amount is required' }, { status: 400 });
    }

    const result = await submitWithdrawal(user.id, { amount: Number(amount) });
    return noStoreJson(result, { status: 201 });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 400 });
  }
}

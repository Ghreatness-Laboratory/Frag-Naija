import { getCurrentUser } from '@/features/auth/server';
import { submitWithdrawal } from '@/features/withdrawals/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

// Legacy endpoint retained for callers that have not migrated to /api/withdraw.
// It now creates the same manual-review request and never initiates a Paystack transfer.
export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
    const { amount } = await request.json();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return noStoreJson({ error: 'A valid amount is required' }, { status: 400 });
    }
    return noStoreJson(await submitWithdrawal(user.id, { amount: numericAmount }), { status: 201 });
  } catch (error) {
    return noStoreJson({ error: error.message }, { status: 400 });
  }
}

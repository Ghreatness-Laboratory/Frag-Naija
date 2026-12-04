import { checkAdmin } from '@/lib/checkAdmin';
import { manualWalletAdjustment } from '@/features/deposits/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const { userId, amount, type, note } = await request.json();

    if (!userId || !amount || !type || !note) {
      return noStoreJson({ error: 'userId, amount, type, and note are required' }, { status: 400 });
    }

    if (!['credit', 'debit'].includes(type)) {
      return noStoreJson({ error: 'type must be credit or debit' }, { status: 400 });
    }

    if (Number(amount) <= 0) {
      return noStoreJson({ error: 'amount must be greater than 0' }, { status: 400 });
    }

    const result = await manualWalletAdjustment({ userId, amount: Number(amount), type, note });
    return noStoreJson(result);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

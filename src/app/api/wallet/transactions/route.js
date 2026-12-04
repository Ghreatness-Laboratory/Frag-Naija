
import { getCurrentUser } from '@/features/auth/server';
import { getWalletTransactions } from '@/features/wagers/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Number(searchParams.get('limit') || '10');

    const transactions = await getWalletTransactions(user.id, {
      limit: Number.isNaN(limit) ? 10 : Math.min(Math.max(limit, 1), 50),
    });

    return noStoreJson(transactions);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

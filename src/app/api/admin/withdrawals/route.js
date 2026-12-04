import { checkAdmin } from '@/lib/checkAdmin';
import { getAllWithdrawals } from '@/features/withdrawals/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || undefined;

    const withdrawals = await getAllWithdrawals({ status });
    return noStoreJson(withdrawals);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

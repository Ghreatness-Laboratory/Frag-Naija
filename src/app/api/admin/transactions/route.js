import { checkAdmin } from '@/lib/checkAdmin';
import { getAllTransactions } from '@/features/deposits/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const { searchParams } = new URL(request.url);
    const page  = Number(searchParams.get('page')  || 1);
    const limit = Number(searchParams.get('limit') || 100);

    const result = await getAllTransactions({ page, limit });
    return noStoreJson(result);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

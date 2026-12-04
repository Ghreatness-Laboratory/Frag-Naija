import { settleWager } from '@/lib/db';
import { checkAdmin } from '@/lib/checkAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function PATCH(request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const { outcome } = await request.json();
    if (!outcome || typeof outcome !== 'string' || !outcome.trim()) {
      return noStoreJson({ error: 'outcome is required' }, { status: 400 });
    }
    const result = await settleWager(params.id, outcome.trim());
    return noStoreJson(result);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

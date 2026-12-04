import { cancelWager } from '@/features/wagers/server';
import { checkAdmin } from '@/lib/checkAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function PATCH(request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const result = await cancelWager(params.id);
    return noStoreJson(result);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

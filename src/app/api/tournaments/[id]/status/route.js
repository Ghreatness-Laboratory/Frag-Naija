import { updateTournamentStatus } from '@/lib/db';
import { checkAdmin } from '@/lib/checkAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function PATCH(request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const { status } = await request.json();
    if (!status) {
      return noStoreJson({ error: 'status is required' }, { status: 400 });
    }
    const data = await updateTournamentStatus(params.id, status);
    return noStoreJson(data);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

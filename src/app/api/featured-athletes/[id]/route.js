import { checkAdmin } from '@/lib/checkAdmin';
import { removeFeaturedAthlete } from '@/features/featuredAthletes.server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function DELETE(_request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    await removeFeaturedAthlete(params.id);
    return noStoreJson({ deleted: true });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

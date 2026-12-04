import { checkAdmin } from '@/lib/checkAdmin';
import { addFeaturedAthlete, getFeaturedAthletes, reorderFeaturedAthletes } from '@/features/featuredAthletes.server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  try {
    return noStoreJson(await getFeaturedAthletes());
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    const body = await request.json();
    if (Array.isArray(body.ids)) return noStoreJson(await reorderFeaturedAthletes(body.ids));
    return noStoreJson(await addFeaturedAthlete(body.athlete_id), { status: 201 });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

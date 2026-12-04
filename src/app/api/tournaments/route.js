import { getTournaments, createTournament } from '@/lib/db';
import { checkAdmin } from '@/lib/checkAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const filters = { status: searchParams.get('status') || '', game_slug: searchParams.get('game_slug') || '' };
    const data = await getTournaments(filters);
    return noStoreJson(data);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const body = await request.json();
    const data = await createTournament(body);
    return noStoreJson(data, { status: 201 });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

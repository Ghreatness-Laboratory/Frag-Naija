import { getTournamentResults, createTournamentResult } from '@/lib/db';
import { checkAdmin } from '@/lib/checkAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    return noStoreJson(await getTournamentResults({ game_slug: searchParams.get('game_slug') || '' }));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try { return noStoreJson(await createTournamentResult(await request.json()), { status: 201 }); }
  catch (e) { return noStoreJson({ error: e.message }, { status: 500 }); }
}

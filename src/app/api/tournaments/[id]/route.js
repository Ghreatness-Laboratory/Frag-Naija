import { getTournamentById, updateTournament, deleteTournament } from '@/lib/db';
import { checkAdmin } from '@/lib/checkAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request, { params }) {
  try {
    const data = await getTournamentById(params.id);
    return noStoreJson(data);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 404 });
  }
}

export async function PUT(request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    const body = await request.json();
    const data = await updateTournament(params.id, body);
    return noStoreJson(data);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    await deleteTournament(params.id);
    return noStoreJson({ deleted: true });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: e.status || 500 });
  }
}

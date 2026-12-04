import { getOrganizationById, updateOrganization, deleteOrganization } from '@/lib/db';
import { checkAdmin } from '@/lib/checkAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(_request, { params }) {
  try { return noStoreJson(await getOrganizationById(params.id)); }
  catch (e) { return noStoreJson({ error: e.message }, { status: 404 }); }
}

export async function PUT(request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try { return noStoreJson(await updateOrganization(params.id, await request.json())); }
  catch (e) { return noStoreJson({ error: e.message }, { status: 500 }); }
}

export async function DELETE(_request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try { await deleteOrganization(params.id); return noStoreJson({ deleted: true }); }
  catch (e) { return noStoreJson({ error: e.message }, { status: 500 }); }
}

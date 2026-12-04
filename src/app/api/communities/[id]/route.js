import { checkAdmin } from '@/lib/checkAdmin';
import { deleteCommunity, updateCommunity } from '@/features/communities/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function PUT(request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    return noStoreJson(await updateCommunity(params.id, await request.json()));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    await deleteCommunity(params.id);
    return noStoreJson({ deleted: true });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

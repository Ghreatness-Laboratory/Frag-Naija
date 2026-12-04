import { checkAdmin } from '@/features/shared/server/adminAuth';
import { deleteMatchResultAlert } from '@/features/notifications/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function DELETE(_request, { params }) {
  const unauthorized = await checkAdmin();
  if (unauthorized) return unauthorized;
  try {
    if (!params?.id) return noStoreJson({ error: 'match result id is required' }, { status: 400 });
    const result = await deleteMatchResultAlert(params.id);
    return noStoreJson(result);
  } catch (error) {
    const status = String(error?.code || '') === 'P0002' ? 404 : 500;
    return noStoreJson({ error: error.message || 'Unable to delete match result.' }, { status });
  }
}

import { checkAdmin } from '@/features/shared/server/adminAuth';
import { createManualMatchUpdateNotification } from '@/features/notifications/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  const unauthorized = await checkAdmin();
  if (unauthorized) return unauthorized;
  try {
    const body = await request.json().catch(() => ({}));
    const result = await createManualMatchUpdateNotification(body);
    return noStoreJson(result, { status: 201 });
  } catch (error) {
    return noStoreJson({ error: error.message || 'Unable to send match update.' }, { status: 400 });
  }
}

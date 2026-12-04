import { getCurrentUser } from '@/features/auth/server';
import { markNotificationsRead } from '@/features/notifications/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
  const { ids } = await request.json().catch(() => ({}));
  return noStoreJson(await markNotificationsRead(user.id, Array.isArray(ids) ? ids : []));
}

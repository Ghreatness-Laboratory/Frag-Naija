import { getCurrentUser } from '@/features/auth/server';
import { registerFcmToken } from '@/features/notifications/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
  const { token } = await request.json().catch(() => ({}));
  if (!token) return noStoreJson({ error: 'Missing FCM token' }, { status: 400 });
  const row = await registerFcmToken(user.id, token);
  return noStoreJson(row);
}

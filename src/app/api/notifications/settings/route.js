import { getCurrentUser } from '@/features/auth/server';
import { getNotificationSettings, saveNotificationSettings } from '@/features/notifications/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return noStoreJson({ match_results_enabled: true, authenticated: false });
  const settings = await getNotificationSettings(user.id);
  return noStoreJson({ ...settings, authenticated: true });
}

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const settings = await saveNotificationSettings(user.id, body);
  return noStoreJson(settings);
}

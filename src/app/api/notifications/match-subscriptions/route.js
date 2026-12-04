import { getCurrentUser } from '@/features/auth/server';
import { setMatchNotificationSubscription } from '@/features/notifications/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
  const { match_result_id, tournament_match_id, subscribed } = await request.json().catch(() => ({}));
  if (!match_result_id && !tournament_match_id) return noStoreJson({ error: 'match_result_id or tournament_match_id is required' }, { status: 400 });
  try {
    const result = await setMatchNotificationSubscription(user.id, match_result_id || null, subscribed !== false, tournament_match_id || null);
    return noStoreJson(result);
  } catch (error) {
    return noStoreJson({ error: error.message || 'Unable to update match alert subscription.' }, { status: 400 });
  }
}

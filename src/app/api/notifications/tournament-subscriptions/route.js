import { getCurrentUser } from '@/features/auth/server';
import { setTournamentNotificationSubscription } from '@/features/notifications/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
  const { tournament_id, subscribed } = await request.json().catch(() => ({}));
  if (!tournament_id) return noStoreJson({ error: 'tournament_id is required' }, { status: 400 });
  try {
    return noStoreJson(await setTournamentNotificationSubscription(user.id, tournament_id, subscribed !== false));
  } catch (error) {
    return noStoreJson({ error: error.message || 'Unable to update tournament alert subscription.' }, { status: 400 });
  }
}

import { getCurrentUser } from '@/features/auth/server';
import { listGamingAlerts, listGamingTracker, listGamingNotifications, getUnreadCount } from '@/features/notifications/server';
import { getTournaments } from '@/features/tournaments/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(request.url);
    if (searchParams.get('summary') === '1') {
      return noStoreJson({ unreadCount: user ? await getUnreadCount(user.id) : 0 });
    }
    const tracker = await listGamingTracker({ userId: user?.id, tournamentId: searchParams.get('tournament') || '', gameSlug: searchParams.get('game') || '', status: searchParams.get('status') || '' });
    const alerts = await listGamingAlerts({ userId: user?.id, tournamentId: searchParams.get('tournament') || '', gameSlug: searchParams.get('game') || '' });
    const notifications = await listGamingNotifications({ userId: user?.id, tournamentId: searchParams.get('tournament') || '', gameSlug: searchParams.get('game') || '' });
    const unreadCount = user ? await getUnreadCount(user.id) : 0;
    const tournaments = tracker.tournaments.length ? tracker.tournaments : await getTournaments({});
    return noStoreJson({ alerts, notifications, unreadCount, tournaments: tournaments.filter((t) => ['live', 'upcoming', 'finished', 'completed'].includes(String(t.display_status || t.status).toLowerCase())), matches: tracker.matches });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}


import { getCurrentUser } from '@/features/auth/server';
import { getUserWagers } from '@/features/wagers/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
    }

    const wagers = await getUserWagers(user.id);
    return noStoreJson(wagers);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

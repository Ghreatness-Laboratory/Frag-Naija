
import { getCurrentUser } from '@/features/auth/server';
import { claimSignupBonus, getSignupBonusStatus } from '@/features/wagers/server';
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

    const status = await getSignupBonusStatus(user.id);
    return noStoreJson(status);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
    }

    const result = await claimSignupBonus(user.id);
    return noStoreJson(result);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

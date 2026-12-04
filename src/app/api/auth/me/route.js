import { cookies } from 'next/headers';
import { getCurrentUser } from '@/features/auth/server';
import { getAdminSessionCookieName, verifyAdminSessionToken } from '@/features/shared/server/adminSession';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (user) return noStoreJson(user);

    const adminToken = cookies().get(getAdminSessionCookieName())?.value;
    if (await verifyAdminSessionToken(adminToken)) {
      return noStoreJson({ id: 'admin', username: 'Admin', role: 'admin', is_admin: true });
    }

    return noStoreJson({ error: 'Not authenticated' }, { status: 401 });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

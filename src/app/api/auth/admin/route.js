import {
  createAdminSessionToken,
  getAdminSessionCookieName,
  getAdminSessionMaxAge,
} from '@/features/shared/server/adminSession';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  try {
    const { password } = await request.json();

    if (!password) {
      return noStoreJson({ error: 'password is required' }, { status: 400 });
    }

    if (!process.env.ADMIN_PASSWORD) {
      return noStoreJson({ error: 'ADMIN_PASSWORD environment variable is not set on the server' }, { status: 500 });
    }

    if (password !== process.env.ADMIN_PASSWORD) {
      return noStoreJson({ error: 'Invalid credentials' }, { status: 401 });
    }

    const response = noStoreJson({ authenticated: true });
    const sessionToken = await createAdminSessionToken();

    response.cookies.set(getAdminSessionCookieName(), sessionToken, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge:   getAdminSessionMaxAge(),
      path:     '/',
    });

    return response;
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

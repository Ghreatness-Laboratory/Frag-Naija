import { registerUser } from '@/features/auth/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  try {
    const { email, password, username, first_name, middle_name, last_name, preferred_game_slug, date_of_birth, referral_code } = await request.json();

    if (!email || !password) {
      return noStoreJson({ error: 'email and password are required' }, { status: 400 });
    }

    const user = await registerUser({ email, password, username, first_name, middle_name, last_name, preferred_game_slug, date_of_birth, referral_code });
    return noStoreJson(user, { status: 201 });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 400 });
  }
}

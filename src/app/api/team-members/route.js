import { checkAdmin } from '@/lib/checkAdmin';
import { createTeamMember, getTeamMembers } from '@/features/teamMembers.server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === '1';
    return noStoreJson(await getTeamMembers({ status: all ? '' : 'Published' }));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    return noStoreJson(await createTeamMember(await request.json()), { status: 201 });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

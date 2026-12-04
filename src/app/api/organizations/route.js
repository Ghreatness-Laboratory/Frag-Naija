import { getOrganizations, createOrganization } from '@/lib/db';
import { checkAdmin } from '@/lib/checkAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  try { return noStoreJson(await getOrganizations()); }
  catch (e) { return noStoreJson({ error: e.message }, { status: 500 }); }
}

export async function POST(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try { return noStoreJson(await createOrganization(await request.json()), { status: 201 }); }
  catch (e) { return noStoreJson({ error: e.message }, { status: 500 }); }
}

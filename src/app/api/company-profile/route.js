import { checkAdmin } from '@/lib/checkAdmin';
import { getCompanyProfile, updateCompanyProfile } from '@/features/companyProfile.server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  try {
    return noStoreJson(await getCompanyProfile());
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    return noStoreJson(await updateCompanyProfile(await request.json()));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

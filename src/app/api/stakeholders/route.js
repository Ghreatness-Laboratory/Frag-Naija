import { checkAdmin } from '@/lib/checkAdmin';
import { createStakeholder, deleteStakeholder, listStakeholders, updateStakeholder } from '@/features/stakeholders.server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const admin = searchParams.get('admin') === '1';
  if (admin) {
    const authErr = await checkAdmin();
    if (authErr) return authErr;
  }
  return noStoreJson(await listStakeholders({ includeDrafts: admin }));
}

export async function POST(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    return noStoreJson(await createStakeholder(await request.json()));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    const body = await request.json();
    return noStoreJson(await updateStakeholder(body.id, body));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    const { searchParams } = new URL(request.url);
    return noStoreJson(await deleteStakeholder(searchParams.get('id')));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

import { checkAdmin } from '@/lib/checkAdmin';
import { createPartner, deletePartner, listPartners, updatePartner } from '@/features/partners.server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  const admin = new URL(request.url).searchParams.get('admin') === '1';
  if (admin) {
    const authErr = await checkAdmin();
    if (authErr) return authErr;
  }
  try {
    return noStoreJson(await listPartners({ includeDrafts: admin }));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    return noStoreJson(await createPartner(await request.json()));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 400 });
  }
}

export async function PUT(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    const body = await request.json();
    return noStoreJson(await updatePartner(body.id, body));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 400 });
  }
}

export async function DELETE(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    return noStoreJson(await deletePartner(new URL(request.url).searchParams.get('id')));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

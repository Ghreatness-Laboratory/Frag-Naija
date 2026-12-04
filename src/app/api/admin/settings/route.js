import { checkAdmin } from '@/lib/checkAdmin';
import { getSettings, updateSetting } from '@/features/settings/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const settings = await getSettings();
    return noStoreJson(settings);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const body = await request.json();
    // body is { key: value, key2: value2, ... }
    await Promise.all(Object.entries(body).map(([k, v]) => updateSetting(k, v)));
    return noStoreJson({ ok: true });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

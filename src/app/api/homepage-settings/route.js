import { checkAdmin } from '@/lib/checkAdmin';
import { getHomepageSettings, updateHomepageSettings } from '@/features/homepage/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  try {
    return noStoreJson(await getHomepageSettings());
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const body = await request.json();
    await updateHomepageSettings(body);
    return noStoreJson({
      ok: true,
      message: 'Homepage settings saved successfully',
    });
  } catch (e) {
    console.error('Failed to save homepage settings:', e);
    return noStoreJson({
      error: e.message || 'Failed to save settings',
    }, { status: 400 });
  }
}

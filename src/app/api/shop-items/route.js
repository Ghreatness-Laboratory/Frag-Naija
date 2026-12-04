import { createShopItem, getShopItems } from '@/features/shop/server';
import { checkAdmin } from '@/lib/checkAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = await getShopItems({
      status: searchParams.get('all') === '1' ? '' : (searchParams.get('status') || 'Published'),
      game_slug: searchParams.get('game_slug') || '',
    });
    return noStoreJson(data);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;
  try {
    const data = await createShopItem(await request.json());
    return noStoreJson(data, { status: 201 });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

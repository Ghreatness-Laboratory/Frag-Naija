import { checkAdmin } from '@/lib/checkAdmin';
import { getCurrentUser } from '@/features/auth/server';
import { getAllNews, createNews } from '@/features/news/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const adminView = searchParams.get('all') === '1';
    if (adminView) {
      const authErr = await checkAdmin();
      if (authErr) return authErr;
      return noStoreJson(await getAllNews({ includeContent: true }));
    }

    const user = await getCurrentUser();
    const data = await getAllNews({ published: true, includeContent: false, currentUserId: user?.id ?? null });
    return noStoreJson(data);
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const body = await request.json();
    const data = await createNews(body);
    return noStoreJson(data, { status: 201 });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

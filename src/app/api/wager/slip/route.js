import { lookupBetSlip } from '@/features/wagers/server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function GET(request) {
  try {
    const code = new URL(request.url).searchParams.get('code');
    return noStoreJson(await lookupBetSlip(code));
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 400 });
  }
}

import { createDuelMatch } from '@/features/duels/server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function POST(request) { try { return noStoreJson(await createDuelMatch(await request.json()), { status: 201 }); } catch (e) { return noStoreJson({ error: e.message }, { status: 400 }); } }

import { checkAdmin } from '@/lib/checkAdmin';
import { settleDuelMatch } from '@/features/duels/server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function PATCH(request, { params }) { const authErr = await checkAdmin(); if (authErr) return authErr; try { const { winner_id } = await request.json(); if (!winner_id) return noStoreJson({ error: 'winner_id is required' }, { status: 400 }); return noStoreJson(await settleDuelMatch(params.id, winner_id)); } catch (e) { return noStoreJson({ error: e.message }, { status: 400 }); } }

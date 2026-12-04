import { getCurrentUser } from '@/features/auth/server';
import { placeDuelWager } from '@/features/duels/server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function POST(request, { params }) { try { const user = await getCurrentUser(); if (!user?.id) return noStoreJson({ error: 'Not authenticated' }, { status: 401 }); const body = await request.json(); const wager = await placeDuelWager({ duel_id: params.id, user_id: user.id, picked_player_id: body.picked_player_id, stake: body.stake }); return noStoreJson(wager, { status: 201 }); } catch (e) { return noStoreJson({ error: e.message }, { status: 400 }); } }

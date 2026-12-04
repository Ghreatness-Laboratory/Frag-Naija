import { getCurrentUser } from '@/features/auth/server';
import { createCustomWager, listCustomWagers } from '@/features/custom-wagers';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function GET(){ const user=await getCurrentUser(); if(!user) return noStoreJson({error:'Login required'},{status:401}); return noStoreJson(await listCustomWagers(user.id)); }
export async function POST(req){ try{ const user=await getCurrentUser(); if(!user) return noStoreJson({error:'Login required'},{status:401}); return noStoreJson(await createCustomWager(user.id, await req.json()), {status:201}); }catch(e){ return noStoreJson({error:e.message},{status:500}); } }

import { getCurrentUser } from '@/features/auth/server';
import { actOnCustomWager } from '@/features/custom-wagers';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function POST(req,{params}){ try{ const user=await getCurrentUser(); if(!user) return noStoreJson({error:'Login required'},{status:401}); const body=await req.json(); return noStoreJson(await actOnCustomWager(user.id, params.id, body.action, body)); }catch(e){ return noStoreJson({error:e.message},{status:500}); } }

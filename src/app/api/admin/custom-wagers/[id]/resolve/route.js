import { checkAdmin } from '@/lib/checkAdmin';
import { adminResolveCustomWager } from '@/features/custom-wagers';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function POST(req,{params}){ const err=await checkAdmin(); if(err) return err; try{ return noStoreJson(await adminResolveCustomWager(null, params.id, await req.json())); }catch(e){ return noStoreJson({error:e.message},{status:500}); } }

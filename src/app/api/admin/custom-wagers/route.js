import { checkAdmin } from '@/lib/checkAdmin';
import { listCustomWagers } from '@/features/custom-wagers';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function GET(){ const err=await checkAdmin(); if(err) return err; return noStoreJson(await listCustomWagers(null,{admin:true})); }

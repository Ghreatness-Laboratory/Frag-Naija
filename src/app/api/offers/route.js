import { getCurrentUser } from '@/features/auth/server';
import { getOffers } from '@/features/offers.server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function GET(){ const user=await getCurrentUser(); if(!user) return noStoreJson({error:'Login required'},{status:401}); return noStoreJson(await getOffers(user.id)); }

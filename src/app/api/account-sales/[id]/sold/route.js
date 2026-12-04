 import { getCurrentUser } from '@/features/auth/server'; import { completeAccountSale } from '@/features/account-sales/server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store'; export async function POST(request,{params}){const user=await getCurrentUser();if(!user)return noStoreJson({error:'Not authenticated'},{status:401});try{return noStoreJson(await completeAccountSale(params.id,user.id,(await request.json()).final_sale_price));}catch(e){return noStoreJson({error:e.message},{status:400});}}

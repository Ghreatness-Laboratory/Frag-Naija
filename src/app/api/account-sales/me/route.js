 import { getCurrentUser } from '@/features/auth/server'; import { getMyAccountSales } from '@/features/account-sales/server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store'; export async function GET(){const user=await getCurrentUser();if(!user)return noStoreJson({error:'Not authenticated'},{status:401});try{return noStoreJson(await getMyAccountSales(user.id));}catch(e){return noStoreJson({error:e.message},{status:500});}}

 import { checkAdmin } from '@/features/shared/server/adminAuth'; import { getCurrentUser } from '@/features/auth/server'; import { reviewAccountSale } from '@/features/account-sales/server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store'; export async function POST(request,{params}){const err=await checkAdmin();if(err)return err;const user=await getCurrentUser();try{return noStoreJson(await reviewAccountSale(params.id,await request.json(),user?.id));}catch(e){return noStoreJson({error:e.message},{status:400});}}

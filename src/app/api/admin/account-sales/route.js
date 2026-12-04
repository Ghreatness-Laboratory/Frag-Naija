 import { checkAdmin } from '@/features/shared/server/adminAuth'; import { accountSaleReviewQueue } from '@/features/account-sales/server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store'; export async function GET(){const err=await checkAdmin();if(err)return err;try{return noStoreJson(await accountSaleReviewQueue());}catch(e){return noStoreJson({error:e.message},{status:500});}}

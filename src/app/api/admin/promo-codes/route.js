import { checkAdmin } from '@/lib/checkAdmin';
import { supabaseAdmin } from '@/features/shared/server/supabaseAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function GET(){ const authErr=await checkAdmin(); if(authErr) return authErr; const {data,error}=await supabaseAdmin.from('promo_codes').select('*').order('created_at',{ascending:false}); if(error) return noStoreJson({error:error.message},{status:500}); return noStoreJson(data||[]); }
export async function POST(req){ const authErr=await checkAdmin(); if(authErr) return authErr; try{ const body=await req.json(); const payload={code:String(body.code||'').trim().toUpperCase(),value_ngn:Number(body.value_ngn),expires_at:body.expires_at||null,usage_limit:body.usage_limit?Number(body.usage_limit):null,per_user_limit:Number(body.per_user_limit||1),is_active:body.is_active!==false}; const {data,error}=await supabaseAdmin.from('promo_codes').insert([payload]).select().single(); if(error) throw error; return noStoreJson(data,{status:201}); }catch(e){ return noStoreJson({error:e.message},{status:400}); } }

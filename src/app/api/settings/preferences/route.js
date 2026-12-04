import { getCurrentUser } from '@/features/auth/server';
import { getUserSettings, updateUserSettings } from '@/features/userProfile.server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function GET(){ const user=await getCurrentUser(); if(!user) return noStoreJson({error:'Login required'},{status:401}); return noStoreJson(await getUserSettings(user.id)); }
export async function PUT(req){ try{ const user=await getCurrentUser(); if(!user) return noStoreJson({error:'Login required'},{status:401}); return noStoreJson(await updateUserSettings(user.id, await req.json())); }catch(e){ return noStoreJson({error:e.message},{status:400}); } }

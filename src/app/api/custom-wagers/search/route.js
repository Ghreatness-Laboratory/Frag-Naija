import { getCurrentUser } from '@/features/auth/server';
import { searchUsersByUsername } from '@/features/custom-wagers';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function GET(req){ const user=await getCurrentUser(); if(!user) return noStoreJson({error:'Login required'},{status:401}); const {searchParams}=new URL(req.url); return noStoreJson(await searchUsersByUsername(searchParams.get('q'), user.id)); }

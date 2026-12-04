import { checkAdmin } from '@/features/shared/server/adminAuth';
import { reviewMarketplaceListing } from '@/features/marketplace/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request, { params }) { const err = await checkAdmin(); if (err) return err; try { return noStoreJson(await reviewMarketplaceListing(params.id, await request.json())); } catch (e) { return noStoreJson({ error: e.message }, { status: 400 }); } }

import { getPublicMarketplaceListings } from '@/features/marketplace/server';
import { noStoreJson } from '@/features/shared/server/noStore';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';
export async function GET(request) { try { const p = new URL(request.url).searchParams; const bool = (v) => v === null || v === '' ? undefined : v === 'true'; return noStoreJson(await getPublicMarketplaceListings({ game_slug: p.get('game_slug') || '', free_agent: bool(p.get('free_agent')), loan_available: bool(p.get('loan_available')) })); } catch (e) { return noStoreJson({ error: e.message }, { status: 500 }); } }

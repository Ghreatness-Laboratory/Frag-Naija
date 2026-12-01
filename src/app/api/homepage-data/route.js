import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/features/shared/server/supabaseAdmin';
import { DEFAULT_HOMEPAGE_SETTINGS, getHomepageSettings } from '@/features/homepage/server';
import { getCompanyProfile } from '@/features/companyProfile.server';
import { getFeaturedAthletes } from '@/features/featuredAthletes.server';
import { listPartners } from '@/features/partners.server';
import { listStakeholders } from '@/features/stakeholders.server';
import { getPublicMarketplaceListings } from '@/features/marketplace/server';

// Featured teams read the manually managed team stats directly on every request
// so an admin save cannot leave a stale duplicate ranking on the home page.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  Pragma: 'no-cache',
  Expires: '0',
};

const TEAM_FIELDS = 'id,name,logo_url,region,rank,points,gold_count,silver_count,bronze_count,kills,strength,game_slug';
const TOURNAMENT_FIELDS = 'id,name,start_date,end_date,status,game,prize_pool,currency';
const WAGER_FIELDS = 'id,question,subtitle,match_name,game_slug,yes_odds,no_odds,yes_price,no_price,pool_total,hot,status,closes_at,featured_on_home,type,options';
const TRANSFER_FIELDS = 'id,from_team,to_team,fee,status,date,athletes(id,name,ign)';
const SHOP_FIELDS = 'id,name,price,currency,image_url,category,status,tutorial_video_url,created_at';

function parseFeaturedIds(value) {
  return String(value ?? '').split(/[\n,]+/).map((id) => id.trim()).filter(Boolean);
}

function sortByIds(rows, ids) {
  if (!ids.length) return rows;
  const rank = new Map(ids.map((id, index) => [id, index]));
  return [...rows].sort((a, b) => (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER));
}

function tournamentSortRank(tournament, nowMs) {
  const status = String(tournament.status ?? '').toLowerCase();
  const startMs = tournament.start_date ? new Date(tournament.start_date).getTime() : Number.NaN;
  const isLive = status === 'live' || (Number.isFinite(startMs) && startMs <= nowMs);
  return {
    tier: isLive ? 0 : 1,
    start: Number.isFinite(startMs) ? startMs : Number.MAX_SAFE_INTEGER,
  };
}

async function readTable(query, fallback = []) {
  const { data, error } = await query;
  if (error) {
    console.error('[homepage-data] table query failed:', error.message);
    return fallback;
  }
  return data ?? fallback;
}

export async function GET() {
  try {
    const now = new Date();
    const nowIso = now.toISOString();
    const nowMs = now.getTime();
    const settings = await getHomepageSettings();
    const featuredTeamIds = parseFeaturedIds(settings.featured_team_ids);

    let teamQuery = supabaseAdmin
      .from('teams')
      .select(TEAM_FIELDS)
      .order('points', { ascending: false })
      .limit(featuredTeamIds.length || 4);
    if (featuredTeamIds.length) teamQuery = teamQuery.in('id', featuredTeamIds);

    const [featuredAthletes, wagers, transfers, shopItems, marketplaceListings, tournaments, teams, companyProfile, stakeholders, partners] = await Promise.all([
      getFeaturedAthletes().catch((err) => {
        console.error('[homepage-data] featuredAthletes failed:', err);
        return [];
      }),
      readTable(
        supabaseAdmin
          .from('wagers')
          .select(WAGER_FIELDS)
          .in('status', ['Active', 'active'])
          .eq('featured_on_home', true)
          .gt('closes_at', nowIso)
          .order('hot', { ascending: false })
          .order('closes_at', { ascending: true })
          .limit(12)
      ),
      readTable(supabaseAdmin.from('transfers').select(TRANSFER_FIELDS).order('date', { ascending: false }).limit(4)),
      readTable(
        supabaseAdmin
          .from('shop_items')
          .select(SHOP_FIELDS)
          .eq('status', 'Published')
          .order('created_at', { ascending: false })
          .limit(4)
      ),
      getPublicMarketplaceListings().catch((err) => {
        console.error('[homepage-data] marketplaceListings failed:', err);
        return [];
      }),
      readTable(
        supabaseAdmin
          .from('tournaments')
          .select(TOURNAMENT_FIELDS)
          .in('status', ['Upcoming', 'Live', 'upcoming', 'live'])
          .or(`end_date.is.null,end_date.gte.${nowIso}`)
          .order('start_date', { ascending: true, nullsFirst: false })
          .limit(24)
      ),
      readTable(teamQuery),
      getCompanyProfile(),
      listStakeholders({ limit: 6 }),
      listPartners().catch((err) => {
        console.error('[homepage-data] partners failed:', err);
        return [];
      }),
    ]);

    const activeFeaturedWagers = (wagers || [])
      .filter((wager) => wager.closes_at && new Date(wager.closes_at).getTime() > nowMs)
      .slice(0, 3);

    const activeTournaments = (tournaments || [])
      .filter((tournament) => {
        if (!tournament.end_date) return true;
        const endMs = new Date(tournament.end_date).getTime();
        return Number.isNaN(endMs) || endMs >= nowMs;
      })
      .sort((a, b) => {
        const ra = tournamentSortRank(a, nowMs);
        const rb = tournamentSortRank(b, nowMs);
        if (ra.tier !== rb.tier) return ra.tier - rb.tier;
        if (ra.start !== rb.start) return ra.start - rb.start;
        return String(a.name ?? '').localeCompare(String(b.name ?? ''));
      })
      .slice(0, 4);

    return NextResponse.json({
      featuredAthletes,
      athletes: featuredAthletes.map((item) => item.athlete).filter(Boolean),
      wagers: activeFeaturedWagers,
      transfers,
      shopItems,
      marketplaceListings: marketplaceListings.slice(0, 4),
      tournaments: activeTournaments,
      teams: sortByIds(teams, featuredTeamIds),
      homepageSettings: { ...DEFAULT_HOMEPAGE_SETTINGS, ...settings },
      companyProfile,
      stakeholders,
      partners,
    }, {
      headers: NO_STORE_HEADERS,
    });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

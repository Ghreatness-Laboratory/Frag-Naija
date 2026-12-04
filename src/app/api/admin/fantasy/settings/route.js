
import { checkAdmin } from '@/features/shared/server/adminAuth';
import { supabaseAdmin } from '@/features/shared/server/supabaseAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

const ALLOWED_TRANSFER_STATUSES = new Set(['open', 'closed', 'scheduled']);
const ALLOWED_CHIP_STATUSES = new Set(['open', 'closed', 'scheduled']);

function cleanWindow(value = {}, fallbackStatus = 'closed') {
  const status = ALLOWED_TRANSFER_STATUSES.has(value.status) || ALLOWED_CHIP_STATUSES.has(value.status) ? value.status : fallbackStatus;
  return { status, opens: value.opens || '', closes: value.closes || '' };
}

export async function PUT(request) {
  const unauthorized = await checkAdmin();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => ({}));
  const gameSlug = body.gameSlug || body.transferWindow?.gameSlug || 'pubg-mobile';
  const prefix = gameSlug.replace(/-/g, '_');

  const transferWindow = {
    gameSlug,
    ...cleanWindow(body.transferWindow, 'closed'),
    transfersRemaining: Math.max(0, Number(body.transferWindow?.transfersRemaining) || 0),
  };
  const chipWindows = {
    triple_captain: cleanWindow(body.chipWindows?.triple_captain, 'closed'),
    manual_substitute: cleanWindow(body.chipWindows?.manual_substitute, 'closed'),
  };

  const upserts = [
    { key: `${prefix}_transfer_window`, value: transferWindow, updated_at: new Date().toISOString() },
    { key: `${prefix}_chip_windows`, value: chipWindows, updated_at: new Date().toISOString() },
  ];

  if (body.budget !== undefined && Number(body.budget) > 0) {
    upserts.push({ key: `${prefix}_budget`, value: Number(body.budget), updated_at: new Date().toISOString() });
  }

  if (body.allow_repick !== undefined) {
    upserts.push({ key: `${prefix}_allow_repick`, value: Boolean(body.allow_repick), updated_at: new Date().toISOString() });
  }

  if (body.reset_at !== undefined) {
    upserts.push({ key: `${prefix}_reset_at`, value: body.reset_at, updated_at: new Date().toISOString() });
  }

  if (body.roster_locked !== undefined) {
    upserts.push({ key: `${prefix}_roster_locked`, value: Boolean(body.roster_locked), updated_at: new Date().toISOString() });
  }

  const { error } = await supabaseAdmin.from('fantasy_settings').upsert(upserts, { onConflict: 'key' });
  if (error) return noStoreJson({ error: error.message }, { status: 500 });
  return noStoreJson({
    gameSlug,
    transferWindow,
    chipWindows,
    budget: body.budget,
    allow_repick: body.allow_repick,
    reset_at: body.reset_at,
    roster_locked: body.roster_locked,
  });
}

export async function GET(request) {
  const unauthorized = await checkAdmin();
  if (unauthorized) return unauthorized;

  const { searchParams } = new URL(request.url);
  const gameSlug = searchParams.get('game_slug') || 'pubg-mobile';
  const prefix = gameSlug.replace(/-/g, '_');

  const { data } = await supabaseAdmin.from('fantasy_settings').select('key, value');
  const settingsMap = Object.fromEntries((data || []).map(r => [r.key, r.value]));

  return noStoreJson({
    game_slug: gameSlug,
    roster_locked: Boolean(settingsMap[`${prefix}_roster_locked`]),
    budget: settingsMap[`${prefix}_budget`] ?? (gameSlug === 'fc-mobile' ? 6000000 : 10000000),
    transferWindow: settingsMap[`${prefix}_transfer_window`],
    chipWindows: settingsMap[`${prefix}_chip_windows`],
    allow_repick: settingsMap[`${prefix}_allow_repick`] ?? true,
    all_settings: settingsMap,
  });
}

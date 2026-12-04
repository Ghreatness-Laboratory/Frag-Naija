
import { checkAdmin } from '@/features/shared/server/adminAuth';
import { supabaseAdmin } from '@/features/shared/server/supabaseAdmin';
import { createMatchResultAlert } from '@/features/notifications/server';

import { isFootballGame } from '@/lib/game-categories';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

function badRequest(message, details = {}) {
  return noStoreJson({ error: message, ...details }, { status: 400 });
}

export async function GET(_request, { params }) {
  const unauthorized = await checkAdmin();
  if (unauthorized) return unauthorized;
  const { data: match, error } = await supabaseAdmin.from('fantasy_matches').select('id, gameweek_id, game_slug, title').eq('id', params.id).maybeSingle();
  if (error || !match) return noStoreJson({ error: 'Fantasy match not found.' }, { status: 404 });
  const [{ data: athletes }, { data: stats }, { data: config }] = await Promise.all([
    supabaseAdmin.from('athletes').select('id, name, ign, known_name, team').eq('game_slug', match.game_slug).eq('is_icon', false),
    supabaseAdmin.from('fantasy_match_stats').select('*').eq('match_id', match.id),
    supabaseAdmin.from('fantasy_scoring_config').select('*').eq('game_slug', match.game_slug).maybeSingle(),
  ]);
  return noStoreJson({ match, athletes: athletes || [], stats: stats || [], config });
}

function normalizeRow(row) {
  return {
    athlete_id: String(row.athlete_id || ''),
    participated: Boolean(row.participated),
    kills: row.kills === '' || row.kills === null || row.kills === undefined ? (row.goals !== undefined ? 0 : null) : Number(row.kills),
    top_three_finish: Boolean(row.top_three_finish),
    match_win: Boolean(row.match_win),
    mvp: Boolean(row.mvp),
    goals: row.goals === '' || row.goals === null || row.goals === undefined ? 0 : Number(row.goals),
    assists: row.assists === '' || row.assists === null || row.assists === undefined ? 0 : Number(row.assists),
    clean_sheet: Boolean(row.clean_sheet),
    result: ['win', 'loss', 'draw'].includes(row.result) ? row.result : null,
    goals_conceded: row.goals_conceded === '' || row.goals_conceded === null || row.goals_conceded === undefined ? 0 : Number(row.goals_conceded),
    finalized: Boolean(row.finalized),
  };
}

export async function POST(request, { params }) {
  const unauthorized = await checkAdmin();
  if (unauthorized) return unauthorized;

  const matchId = params.id;
  const body = await request.json().catch(() => ({}));
  const rows = Array.isArray(body.rows) ? body.rows.map(normalizeRow) : [];
  const finalize = Boolean(body.finalize);

  if (!rows.length) return badRequest('Add at least one athlete before saving match stats.');

  const { data: match, error: matchError } = await supabaseAdmin
    .from('fantasy_matches')
    .select('id, gameweek_id, game_slug, title, team_a, team_b, status')
    .eq('id', matchId)
    .single();
  if (matchError || !match) return noStoreJson({ error: 'Fantasy match not found.' }, { status: 404 });

  const isFootball = isFootballGame(match.game_slug);

  const incompleteRows = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => {
      if (!row.athlete_id) return true;
      if (isFootball) {
        return !Number.isFinite(row.goals) || row.goals < 0 || !Number.isFinite(row.goals_conceded) || row.goals_conceded < 0 || !row.result;
      }
      return !Number.isFinite(row.kills) || row.kills < 0;
    });

  if (incompleteRows.length) {
    return badRequest(
      isFootball
        ? 'Every athlete row must have goals, goals conceded, and a Win, Loss, or Draw result.'
        : 'Every roster row must have an athlete and an explicit non-negative kill count.',
      { incompleteRows: incompleteRows.map(({ index }) => index) }
    );
  }

  const mvpCount = rows.filter((row) => row.mvp).length;
  if (mvpCount > 1) return badRequest('Only one athlete can be marked MVP for a match.');

  const now = new Date().toISOString();
  const upserts = rows.map((row) => ({
    match_id: match.id,
    gameweek_id: match.gameweek_id,
    athlete_id: row.athlete_id,
    participated: row.participated,
    kills: row.kills ?? 0,
    top_three_finish: row.top_three_finish,
    match_win: row.match_win,
    mvp: row.mvp,
    goals: row.goals,
    assists: row.assists,
    clean_sheet: row.clean_sheet,
    result: row.result,
    goals_conceded: row.goals_conceded,
    finalized: finalize,
    stats_last_edited_at: now,
  }));

  const { error: upsertError } = await supabaseAdmin
    .from('fantasy_match_stats')
    .upsert(upserts, { onConflict: 'match_id,athlete_id' });
  if (upsertError) return noStoreJson({ error: upsertError.message }, { status: 500 });

  for (const row of upserts) {
    const { data: points, error: pointsError } = await supabaseAdmin.rpc('calculate_fantasy_match_points', {
      p_game_slug: match.game_slug,
      p_participated: row.participated,
      p_kills: row.kills,
      p_top_three_finish: row.top_three_finish,
      p_match_win: row.match_win,
      p_mvp: row.mvp,
      p_goals: row.goals,
      p_assists: row.assists,
      p_clean_sheet: row.clean_sheet,
      p_result: row.result,
      p_goals_conceded: row.goals_conceded,
    });
    if (pointsError) return noStoreJson({ error: pointsError.message }, { status: 500 });
    const { error: updateError } = await supabaseAdmin
      .from('fantasy_match_stats')
      .update({ fantasy_points: points, stats_last_edited_at: now })
      .eq('match_id', match.id)
      .eq('athlete_id', row.athlete_id);
    if (updateError) return noStoreJson({ error: updateError.message }, { status: 500 });

    // Sync recent and total fantasy points on athlete record
    const { data: athlete } = await supabaseAdmin
      .from('athletes')
      .select('total_fantasy_points')
      .eq('id', row.athlete_id)
      .maybeSingle();
    const currentTotal = Number(athlete?.total_fantasy_points) || 0;
    await supabaseAdmin
      .from('athletes')
      .update({
        recent_fantasy_points: points,
        total_fantasy_points: currentTotal + Number(points || 0),
        updated_at: now,
      })
      .eq('id', row.athlete_id);
  }

  await supabaseAdmin.rpc('refresh_fantasy_gameweek_points', { p_gameweek_id: match.gameweek_id });
  await supabaseAdmin
    .from('fantasy_matches')
    .update({ status: finalize ? 'finalized' : 'stats_entered', stats_last_edited_at: now, updated_at: now })
    .eq('id', match.id);

  const { data: savedRows } = await supabaseAdmin
    .from('fantasy_match_stats')
    .select('*, athletes(id, name, ign, known_name, team)')
    .eq('match_id', match.id)
    .order('created_at');

  let alert = null;
  if (finalize && match.status !== 'finalized') {
    const winnerRow = (savedRows || []).find((row) => row.match_win);
    const mvpRow = (savedRows || []).find((row) => row.mvp);
    if (winnerRow && mvpRow) {
      try {
        alert = await createMatchResultAlert({
          source_type: 'fantasy_match',
          source_id: match.id,
          game_slug: match.game_slug,
          match_title: match.title,
          winner_name: winnerRow.athletes?.team || winnerRow.athletes?.known_name || winnerRow.athletes?.ign || winnerRow.athletes?.name || 'Winner',
          winner_ref_type: winnerRow.athletes?.team ? 'team' : 'athlete',
          winner_ref_id: winnerRow.athlete_id,
          mvp_name: mvpRow.athletes?.known_name || mvpRow.athletes?.ign || mvpRow.athletes?.name || 'MVP',
          mvp_athlete_id: mvpRow.athlete_id,
          finalized_at: now,
        });
      } catch (error) {
        console.error('Fantasy stat save completed, but Gaming Alerts result linkage failed:', error);
        alert = { error: error.message };
      }
    }
  }

  return noStoreJson({ rows: savedRows || [], stats_last_edited_at: now, alert });
}

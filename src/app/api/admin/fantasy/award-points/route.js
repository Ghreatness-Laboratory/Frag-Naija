import { checkAdmin } from '@/features/shared/server/adminAuth';
import { supabaseAdmin } from '@/features/shared/server/supabaseAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  const unauthorized = await checkAdmin();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => ({}));
  const athleteId = String(body.athlete_id || '').trim();
  const points = Number(body.points);
  const mode = body.mode === 'set' ? 'set' : 'add';

  if (!athleteId) {
    return noStoreJson({ error: 'athlete_id is required.' }, { status: 400 });
  }

  if (!Number.isFinite(points)) {
    return noStoreJson({ error: 'points must be a valid number.' }, { status: 400 });
  }

  const { data: athlete, error: fetchError } = await supabaseAdmin
    .from('athletes')
    .select('*')
    .eq('id', athleteId)
    .single();

  if (fetchError || !athlete) {
    return noStoreJson({ error: 'Athlete not found.' }, { status: 404 });
  }

  const existingTotal = Number(athlete.total_fantasy_points) || 0;
  const newRecent = points;
  const newTotal = mode === 'set' ? points : Math.max(0, existingTotal + points);

  const { data: updated, error: updateError } = await supabaseAdmin
    .from('athletes')
    .update({
      recent_fantasy_points: newRecent,
      total_fantasy_points: newTotal,
      updated_at: new Date().toISOString(),
    })
    .eq('id', athleteId)
    .select()
    .single();

  if (updateError) {
    return noStoreJson({ error: updateError.message }, { status: 500 });
  }

  return noStoreJson({
    success: true,
    athlete: updated,
    pointsAwarded: points,
    newRecent,
    newTotal,
  });
}

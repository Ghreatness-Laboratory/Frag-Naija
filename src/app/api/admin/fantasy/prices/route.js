import { checkAdmin } from '@/lib/checkAdmin';
import { supabaseAdmin } from '@/features/shared/server/supabaseAdmin';
import { calculateUniqueFantasyPrices } from '@/lib/fantasy-pricing';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST() {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  const { data: athletes, error } = await supabaseAdmin.from('athletes').select('*');
  if (error) return noStoreJson({ error: error.message }, { status: 500 });

  const prices = calculateUniqueFantasyPrices(athletes || []);
  const updates = Array.from(prices.entries()).map(([id, fantasy_price]) => ({ id, fantasy_price }));

  for (const update of updates) {
    const { error: updateError } = await supabaseAdmin.from('athletes').update({ fantasy_price: update.fantasy_price }).eq('id', update.id);
    if (updateError) return noStoreJson({ error: updateError.message }, { status: 500 });
  }

  return noStoreJson({ updated: updates.length, duplicate_prices: 0 });
}

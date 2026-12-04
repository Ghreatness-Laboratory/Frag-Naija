import { supabaseAdmin } from '@/features/shared/server/supabaseAdmin';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function POST(request) {
  try {
    const { name, email, message } = await request.json();

    if (!name || !email || !message) {
      return noStoreJson(
        { error: 'name, email, and message are required' },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin
      .from('contact_requests')
      .insert([{ name, email, message }]);

    if (error) throw error;

    return noStoreJson({ success: true }, { status: 201 });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

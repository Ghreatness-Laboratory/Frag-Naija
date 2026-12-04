import { getCurrentUser } from '@/features/auth/server';
import { noStoreJson } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) return noStoreJson({ error: 'Not authenticated' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const account_number = searchParams.get('account_number');
    const bank_code      = searchParams.get('bank_code');

    if (!account_number || !bank_code) {
      return noStoreJson(
        { error: 'account_number and bank_code are required' },
        { status: 400 }
      );
    }

    const res = await fetch(
      `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(account_number)}&bank_code=${encodeURIComponent(bank_code)}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
        cache: 'no-store',
      }
    );

    const json = await res.json();
    return noStoreJson(json, { status: res.status });
  } catch (e) {
    return noStoreJson({ error: e.message }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { getActiveWagers } from '@/lib/db';
import { NO_STORE_HEADERS } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request) {
  const headers = {
    ...NO_STORE_HEADERS,
    'x-generated-at': new Date().toISOString(),
  };

  try {
    const { searchParams } = new URL(request.url);
    const game_slug = searchParams.get('game') || searchParams.get('game_slug') || '';
    const data = await getActiveWagers({ game_slug });
    return NextResponse.json(Array.isArray(data) ? data : [], { headers });
  } catch (e) {
    console.error('Failed to fetch active wagers:', e);
    return NextResponse.json([], { headers });
  }
}

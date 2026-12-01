import { NextResponse } from 'next/server';
import { getActiveWagers } from '@/lib/db';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const game_slug = searchParams.get('game') || searchParams.get('game_slug') || '';
    const data = await getActiveWagers({ game_slug });
    return NextResponse.json(Array.isArray(data) ? data : [], { headers: NO_STORE_HEADERS });
  } catch (e) {
    console.error('Failed to fetch active wagers:', e);
    return NextResponse.json([], { headers: NO_STORE_HEADERS });
  }
}

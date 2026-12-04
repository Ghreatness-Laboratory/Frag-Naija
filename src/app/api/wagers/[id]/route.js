import { NextResponse } from 'next/server';
import { getWagerById, updateWager, deleteWager } from '@/lib/db';
import { checkAdmin } from '@/lib/checkAdmin';
import { NO_STORE_HEADERS } from '@/features/shared/server/noStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET(request, { params }) {
  try {
    const data = await getWagerById(params.id);
    return NextResponse.json(data, { headers: NO_STORE_HEADERS });
  } catch (e) {
    const message = e?.message || 'Wager not found';
    return NextResponse.json({ error: message }, { status: 404, headers: NO_STORE_HEADERS });
  }
}

export async function PUT(request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const body = await request.json();
    const data = await updateWager(params.id, body);
    return NextResponse.json(data, { headers: NO_STORE_HEADERS });
  } catch (e) {
    const message = e?.message || 'Failed to update wager';
    const isValidationError = [
      'Wager ID is required.',
      'No valid wager fields provided to update.',
      'Question, match / game fixture, and closing time are required.',
      'Choose a valid wager type.',
      'Pick wagers need at least two named options with odds greater than 1.',
    ].includes(message);
    return NextResponse.json({ error: message }, { status: isValidationError ? 400 : 500, headers: NO_STORE_HEADERS });
  }
}

export async function DELETE(request, { params }) {
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    const result = await deleteWager(params.id);
    return NextResponse.json(result || { deleted: true }, { headers: NO_STORE_HEADERS });
  } catch (e) {
    const message = e?.message || 'Failed to delete wager';
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE_HEADERS });
  }
}

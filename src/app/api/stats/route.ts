import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { getArenaStats } from '@/db/repository';

export async function GET() {
  try {
    const { db } = await getDb();
    const stats = await getArenaStats(db);
    return NextResponse.json(stats);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load stats' },
      { status: 500 }
    );
  }
}

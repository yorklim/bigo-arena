import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { saveCompletedRun } from '@/db/repository';
import { saveRunPayloadSchema } from '@/db/validation';

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = saveRunPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const { db } = await getDb();
    const result = await saveCompletedRun(db, parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save run' },
      { status: 500 }
    );
  }
}

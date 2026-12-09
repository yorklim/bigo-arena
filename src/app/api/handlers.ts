import type { ArenaDb } from '../../db/client.ts';
import { getArenaStats, saveCompletedRun } from '../../db/repository.ts';
import { saveRunPayloadSchema } from '../../db/validation.ts';

export type DbProvider = ArenaDb | (() => Promise<ArenaDb>);

async function resolveDb(dbOrGetter: DbProvider): Promise<ArenaDb> {
  return typeof dbOrGetter === 'function' ? await dbOrGetter() : dbOrGetter;
}

export async function handleGetStats(dbOrGetter: DbProvider): Promise<Response> {
  try {
    const db = await resolveDb(dbOrGetter);
    const stats = await getArenaStats(db);
    return Response.json(stats, { status: 200 });
  } catch {
    return Response.json({ error: 'Failed to load stats.' }, { status: 500 });
  }
}

export async function handlePostRun(
  request: Request,
  dbOrGetter: DbProvider
): Promise<Response> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = saveRunPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const db = await resolveDb(dbOrGetter);
    const result = await saveCompletedRun(db, parsed.data);
    return Response.json(result, { status: 201 });
  } catch {
    return Response.json({ error: 'Failed to save run.' }, { status: 500 });
  }
}

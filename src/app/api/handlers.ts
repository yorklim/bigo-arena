import type { ArenaDb } from '../../db/client.ts';
import { getArenaStats, saveCompletedRun } from '../../db/repository.ts';
import { saveRunPayloadSchema } from '../../db/validation.ts';

export async function handleGetStats(db: ArenaDb): Promise<Response> {
  try {
    const stats = await getArenaStats(db);
    return Response.json(stats, { status: 200 });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to load stats' },
      { status: 500 }
    );
  }
}

export async function handlePostRun(request: Request, db: ArenaDb): Promise<Response> {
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
    const result = await saveCompletedRun(db, parsed.data);
    return Response.json(result, { status: 201 });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to save run' },
      { status: 500 }
    );
  }
}

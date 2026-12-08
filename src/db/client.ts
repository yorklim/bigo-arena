import { createClient, type Client } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import * as schema from './schema.ts';

export type ArenaDb = LibSQLDatabase<typeof schema>;

export async function ensureSchema(client: Client): Promise<void> {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mode TEXT NOT NULL,
      mode_label TEXT NOT NULL,
      outcome TEXT NOT NULL,
      monsters_defeated INTEGER NOT NULL,
      critical_hits INTEGER NOT NULL,
      hints_used INTEGER NOT NULL,
      timeouts_taken INTEGER NOT NULL,
      hp_lost_to_hints INTEGER NOT NULL,
      hp_lost_to_timers INTEGER NOT NULL,
      remaining_hp INTEGER NOT NULL,
      best_streak INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    )
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
      monster_id TEXT NOT NULL,
      data_structure TEXT NOT NULL,
      problem_id TEXT NOT NULL,
      rating TEXT NOT NULL,
      detected_complexity TEXT,
      optimal_complexity TEXT NOT NULL,
      damage_dealt INTEGER NOT NULL,
      damage_taken INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    )
  `);
}

let cachedPromise: Promise<{ client: Client; db: ArenaDb }> | null = null;

export function getDb(): Promise<{ client: Client; db: ArenaDb }> {
  if (!cachedPromise) {
    cachedPromise = (async () => {
      const url = process.env.DATABASE_URL ?? 'file:./local.db';
      const authToken = process.env.DATABASE_AUTH_TOKEN;
      const client = createClient(authToken ? { url, authToken } : { url });
      await ensureSchema(client);
      const db = drizzle(client, { schema });
      return { client, db };
    })();
  }
  return cachedPromise;
}

export async function createMemoryDb(): Promise<{ client: Client; db: ArenaDb }> {
  const client = createClient({ url: ':memory:' });
  await ensureSchema(client);
  const db = drizzle(client, { schema });
  return { client, db };
}

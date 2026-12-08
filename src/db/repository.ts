import { desc } from 'drizzle-orm';
import type { DataStructureType } from '../domain/types.ts';
import type { ArenaDb } from './client.ts';
import { attempts, runs, type RunRow } from './schema.ts';
import type { SaveRunPayload } from './validation.ts';

export interface DataStructureMastery {
  dataStructure: DataStructureType;
  totalAttempts: number;
  criticalHits: number;
  critRate: number;
}

export interface ArenaStatsSummary {
  totalRuns: number;
  victories: number;
  totalMonstersDefeated: number;
  totalCriticalHits: number;
  mastery: DataStructureMastery[];
  recentRuns: RunRow[];
}

const ALL_DS: DataStructureType[] = ['array', 'hashmap', 'stack', 'tree', 'dp'];

export async function saveCompletedRun(
  db: ArenaDb,
  payload: SaveRunPayload
): Promise<{ runId: number }> {
  const now = new Date();
  const [inserted] = await db
    .insert(runs)
    .values({
      mode: payload.mode,
      modeLabel: payload.modeLabel,
      outcome: payload.outcome,
      monstersDefeated: payload.monstersDefeated,
      criticalHits: payload.criticalHits,
      hintsUsed: payload.hintsUsed,
      timeoutsTaken: payload.timeoutsTaken,
      hpLostToHints: payload.hpLostToHints,
      hpLostToTimers: payload.hpLostToTimers,
      remainingHp: payload.remainingHp,
      bestStreak: payload.bestStreak,
      createdAt: now,
    })
    .returning({ id: runs.id });

  if (payload.attempts.length > 0) {
    await db.insert(attempts).values(
      payload.attempts.map((a) => ({
        runId: inserted.id,
        monsterId: a.monsterId,
        dataStructure: a.dataStructure,
        problemId: a.problemId,
        rating: a.rating,
        detectedComplexity: a.detectedComplexity,
        optimalComplexity: a.optimalComplexity,
        detectedSpaceComplexity: a.detectedSpaceComplexity ?? null,
        optimalSpaceComplexity: a.optimalSpaceComplexity ?? 'O(n)',
        damageDealt: a.damageDealt,
        damageTaken: a.damageTaken,
        createdAt: now,
      }))
    );
  }

  return { runId: inserted.id };
}

export async function getArenaStats(db: ArenaDb): Promise<ArenaStatsSummary> {
  const allRuns = await db.select().from(runs).orderBy(desc(runs.createdAt)).limit(50);
  const allAttempts = await db.select().from(attempts);

  const byDs = new Map<DataStructureType, { total: number; crits: number }>();
  for (const ds of ALL_DS) {
    byDs.set(ds, { total: 0, crits: 0 });
  }

  for (const row of allAttempts) {
    const ds = row.dataStructure as DataStructureType;
    const bucket = byDs.get(ds);
    if (!bucket) continue;
    bucket.total += 1;
    if (row.rating === 'CRITICAL') bucket.crits += 1;
  }

  const mastery: DataStructureMastery[] = ALL_DS.map((ds) => {
    const bucket = byDs.get(ds)!;
    return {
      dataStructure: ds,
      totalAttempts: bucket.total,
      criticalHits: bucket.crits,
      critRate: bucket.total > 0 ? Math.round((bucket.crits / bucket.total) * 100) : 0,
    };
  });

  return {
    totalRuns: allRuns.length,
    victories: allRuns.filter((r) => r.outcome === 'victory').length,
    totalMonstersDefeated: allRuns.reduce((sum, r) => sum + r.monstersDefeated, 0),
    totalCriticalHits: allRuns.reduce((sum, r) => sum + r.criticalHits, 0),
    mastery,
    recentRuns: allRuns.slice(0, 8),
  };
}

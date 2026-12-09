import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryDb } from './client.ts';
import { getArenaStats, saveCompletedRun } from './repository.ts';
import { saveRunPayloadSchema } from './validation.ts';

describe('DB repository and boundary validation', () => {
  it('persists a run with attempts and aggregates per-data-structure mastery', async () => {
    const { db, client } = await createMemoryDb();
    try {
      const payload = saveRunPayloadSchema.parse({
        mode: 'random-gauntlet',
        modeLabel: 'Random Gauntlet',
        outcome: 'victory',
        monstersDefeated: 2,
        optimalHits: 1,
        hintsUsed: 1,
        timeoutsTaken: 0,
        hpLostToHints: 10,
        hpLostToTimers: 0,
        remainingHp: 72,
        attempts: [
          {
            monsterId: 'hash-mimic',
            dataStructure: 'hashmap',
            problemId: 'two-sum',
            rating: 'GLANCING',
            detectedComplexity: 'O(n^2)',
            optimalComplexity: 'O(n)',
            damageDealt: 40,
            damageTaken: 18,
          },
          {
            monsterId: 'hash-mimic',
            dataStructure: 'hashmap',
            problemId: 'two-sum',
            rating: 'OPTIMAL',
            detectedComplexity: 'O(n)',
            optimalComplexity: 'O(n)',
            damageDealt: 100,
            damageTaken: 0,
          },
        ],
      });

      const saved = await saveCompletedRun(db, payload);
      assert.ok(saved.runId > 0);

      const stats = await getArenaStats(db);
      assert.equal(stats.totalRuns, 1);
      assert.equal(stats.victories, 1);
      assert.equal(stats.totalMonstersDefeated, 2);

      const hashMastery = stats.mastery.find((m) => m.dataStructure === 'hashmap')!;
      assert.equal(hashMastery.totalAttempts, 2);
      assert.equal(hashMastery.optimalHits, 1);
      assert.equal(hashMastery.optimalRate, 50);
    } finally {
      client.close();
    }
  });

  it('rejects malformed payloads at the Zod boundary', () => {
    const parsed = saveRunPayloadSchema.safeParse({
      mode: 'invalid-mode',
      remainingHp: 999,
    });
    assert.equal(parsed.success, false);
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryDb } from '../../db/client.ts';
import type { ArenaStatsSummary } from '../../db/repository.ts';
import { handleGetStats, handlePostRun } from './handlers.ts';

function jsonPostRequest(body: unknown): Request {
  return new Request('http://localhost:3000/api/runs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('HTTP API route handlers (/api/runs and /api/stats)', () => {
  it('saves a valid run via POST /api/runs (201) and serves updated mastery via GET /api/stats (200)', async () => {
    const { db, client } = await createMemoryDb();
    try {
      const postRes = await handlePostRun(
        jsonPostRequest({
          mode: 'duel',
          modeLabel: 'Duel: Hash Mimic',
          outcome: 'victory',
          monstersDefeated: 1,
          optimalHits: 1,
          hintsUsed: 0,
          timeoutsTaken: 0,
          hpLostToHints: 0,
          hpLostToTimers: 0,
          remainingHp: 100,
          attempts: [
            {
              monsterId: 'hash-mimic',
              dataStructure: 'hashmap',
              problemId: 'two-sum',
              rating: 'GLANCING',
              detectedComplexity: 'O(n^2)',
              optimalComplexity: 'O(n)',
              detectedSpaceComplexity: 'O(1)',
              optimalSpaceComplexity: 'O(n)',
              damageDealt: 40,
              damageTaken: 14,
            },
            {
              monsterId: 'hash-mimic',
              dataStructure: 'hashmap',
              problemId: 'two-sum',
              rating: 'OPTIMAL',
              detectedComplexity: 'O(n)',
              optimalComplexity: 'O(n)',
              detectedSpaceComplexity: 'O(n)',
              optimalSpaceComplexity: 'O(n)',
              damageDealt: 100,
              damageTaken: 0,
            },
          ],
        }),
        db
      );

      assert.equal(postRes.status, 201);
      const postJson = (await postRes.json()) as { runId: number };
      assert.ok(postJson.runId > 0);

      const getRes = await handleGetStats(db);
      assert.equal(getRes.status, 200);
      const stats = (await getRes.json()) as ArenaStatsSummary;

      assert.equal(stats.totalRuns, 1);
      assert.equal(stats.victories, 1);
      assert.equal(stats.totalOptimalHits, 1);
      const hash = stats.mastery.find((m) => m.dataStructure === 'hashmap')!;
      assert.equal(hash.totalAttempts, 2);
      assert.equal(hash.optimalHits, 1);
      assert.equal(hash.optimalRate, 50);
    } finally {
      client.close();
    }
  });

  it('keeps legacy CRITICAL ratings compatible in optimalRate aggregation', async () => {
    const { db, client } = await createMemoryDb();
    try {
      const postRes = await handlePostRun(
        jsonPostRequest({
          mode: 'duel',
          modeLabel: 'Legacy Duel',
          outcome: 'victory',
          monstersDefeated: 1,
          optimalHits: 1,
          hintsUsed: 0,
          timeoutsTaken: 0,
          hpLostToHints: 0,
          hpLostToTimers: 0,
          remainingHp: 100,
          attempts: [
            {
              monsterId: 'memo-dragon',
              dataStructure: 'dp',
              problemId: 'house-robber',
              rating: 'CRITICAL',
              detectedComplexity: 'O(n)',
              optimalComplexity: 'O(n)',
              damageDealt: 125,
              damageTaken: 0,
            },
          ],
        }),
        db
      );
      assert.equal(postRes.status, 201);

      const getRes = await handleGetStats(db);
      const stats = (await getRes.json()) as ArenaStatsSummary;
      const dp = stats.mastery.find((m) => m.dataStructure === 'dp')!;
      assert.equal(dp.optimalHits, 1);
      assert.equal(dp.optimalRate, 100);
    } finally {
      client.close();
    }
  });

  it('returns 400 on malformed JSON body', async () => {
    const { db, client } = await createMemoryDb();
    try {
      const res = await handlePostRun(jsonPostRequest('{not-valid-json'), db);
      assert.equal(res.status, 400);
      const body = (await res.json()) as { error: string };
      assert.equal(body.error, 'Invalid JSON body');
    } finally {
      client.close();
    }
  });

  it('returns 400 with field details on invalid payload schema', async () => {
    const { db, client } = await createMemoryDb();
    try {
      const res = await handlePostRun(
        jsonPostRequest({
          mode: 'unknown-mode',
          remainingHp: 999,
        }),
        db
      );
      assert.equal(res.status, 400);
      const body = (await res.json()) as { error: string; details?: unknown };
      assert.equal(body.error, 'Validation failed');
      assert.ok(body.details);
    } finally {
      client.close();
    }
  });

  it('returns 400 on malformed JSON or invalid payload before resolving DB', async () => {
    let dbCalls = 0;
    const failingDb = async () => {
      dbCalls += 1;
      throw new Error('SQLITE_CANTOPEN');
    };

    const badJsonRes = await handlePostRun(jsonPostRequest('{broken'), failingDb);
    assert.equal(badJsonRes.status, 400);
    assert.match(badJsonRes.headers.get('content-type') ?? '', /application\/json/);
    assert.deepEqual(await badJsonRes.json(), { error: 'Invalid JSON body' });
    assert.equal(dbCalls, 0);

    const invalidPayloadRes = await handlePostRun(
      jsonPostRequest({ mode: 'nope', remainingHp: -5 }),
      failingDb
    );
    assert.equal(invalidPayloadRes.status, 400);
    assert.match(invalidPayloadRes.headers.get('content-type') ?? '', /application\/json/);
    const invalidBody = (await invalidPayloadRes.json()) as { error: string; details?: unknown };
    assert.equal(invalidBody.error, 'Validation failed');
    assert.ok(invalidBody.details);
    assert.equal(dbCalls, 0);
  });

  it('returns JSON 500 when DB connection fails on GET /api/stats and POST /api/runs', async () => {
    const failingDb = async () => {
      throw new Error('DB unavailable');
    };

    const getRes = await handleGetStats(failingDb);
    assert.equal(getRes.status, 500);
    assert.match(getRes.headers.get('content-type') ?? '', /application\/json/);
    assert.deepEqual(await getRes.json(), { error: 'Failed to load stats.' });

    const postRes = await handlePostRun(
      jsonPostRequest({
        mode: 'duel',
        modeLabel: 'Duel: Hash Mimic',
        outcome: 'victory',
        monstersDefeated: 1,
        optimalHits: 1,
        hintsUsed: 0,
        timeoutsTaken: 0,
        hpLostToHints: 0,
        hpLostToTimers: 0,
        remainingHp: 100,
        attempts: [],
      }),
      failingDb
    );
    assert.equal(postRes.status, 500);
    assert.match(postRes.headers.get('content-type') ?? '', /application\/json/);
    assert.deepEqual(await postRes.json(), { error: 'Failed to save run.' });
  });
});

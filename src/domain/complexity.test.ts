import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { classifyComplexity, getDamageTiers, resolveCombat } from './complexity.ts';
import { MONSTERS } from './monsters.ts';
import { PROBLEMS } from './problems.ts';
import type { ExecutionOutcome, OpSample } from './types.ts';

describe('classifyComplexity (deterministic operation samples)', () => {
  it('classifies O(log n) binary search op counts', () => {
    const samples: OpSample[] = [
      { n: 64, ops: 8 },
      { n: 256, ops: 10 },
      { n: 1024, ops: 12 },
      { n: 4096, ops: 14 },
    ];
    assert.equal(classifyComplexity(samples).complexity, 'O(log n)');
  });

  it('classifies O(n) linear op counts', () => {
    const samples: OpSample[] = [
      { n: 64, ops: 65 },
      { n: 256, ops: 257 },
      { n: 1024, ops: 1025 },
      { n: 4096, ops: 4097 },
    ];
    assert.equal(classifyComplexity(samples).complexity, 'O(n)');
  });

  it('classifies O(n log n) sort op counts', () => {
    const samples: OpSample[] = [
      { n: 64, ops: 512 },
      { n: 256, ops: 2560 },
      { n: 1024, ops: 12288 },
      { n: 4096, ops: 57344 },
    ];
    assert.equal(classifyComplexity(samples).complexity, 'O(n log n)');
  });

  it('classifies O(n^2) capped quadratic op counts', () => {
    const samples: OpSample[] = [
      { n: 64, ops: 2080 },
      { n: 256, ops: 32896 },
      { n: 1024, ops: 400000, capped: true },
    ];
    assert.equal(classifyComplexity(samples).complexity, 'O(n^2)');
  });

  it('classifies O(2^n) exponential explosion on small N', () => {
    const samples: OpSample[] = [
      { n: 12, ops: 754 },
      { n: 16, ops: 5168 },
      { n: 20, ops: 35422 },
      { n: 24, ops: 242786 },
    ];
    assert.equal(classifyComplexity(samples).complexity, 'O(2^n)');
  });
});

describe('resolveCombat (complexity-scaled battle damage)', () => {
  const mimic = MONSTERS.find((m) => m.id === 'hash-mimic')!;
  const twoSum = PROBLEMS['two-sum'];

  it('lands lethal CRITICAL hit with heal on optimal O(n)', () => {
    const outcome: ExecutionOutcome = {
      allPassed: true,
      testResults: [],
      opSamples: [],
      detectedComplexity: 'O(n)',
      stdout: [],
    };
    const res = resolveCombat(outcome, twoSum, mimic, 2);
    assert.equal(res.rating, 'CRITICAL');
    assert.ok(res.playerDamageDealt >= mimic.maxHp);
    assert.equal(res.monsterDamageDealt, 0);
    assert.equal(res.playerHeal, 10);
  });

  it('deals partial SOLID damage and triggers counterattack on O(n log n)', () => {
    const outcome: ExecutionOutcome = {
      allPassed: true,
      testResults: [],
      opSamples: [],
      detectedComplexity: 'O(n log n)',
      stdout: [],
    };
    const res = resolveCombat(outcome, twoSum, mimic, 0);
    assert.equal(res.rating, 'SOLID');
    assert.equal(res.playerDamageDealt, Math.round(mimic.maxHp * 0.6));
    assert.ok(res.monsterDamageDealt > 0);
  });

  it('deals GLANCING damage and full counterattack on O(n^2) brute force', () => {
    const outcome: ExecutionOutcome = {
      allPassed: true,
      testResults: [],
      opSamples: [],
      detectedComplexity: 'O(n^2)',
      stdout: [],
    };
    const res = resolveCombat(outcome, twoSum, mimic, 0);
    assert.equal(res.rating, 'GLANCING');
    assert.equal(res.playerDamageDealt, Math.round(mimic.maxHp * 0.35));
    assert.equal(res.monsterDamageDealt, mimic.attackPower);
  });

  it('deals zero damage and counters when tests fail', () => {
    const outcome: ExecutionOutcome = {
      allPassed: false,
      testResults: [{ name: 'Basic pair', passed: false, expected: [0, 1], actual: [0, 0] }],
      opSamples: [],
      stdout: [],
    };
    const res = resolveCombat(outcome, twoSum, mimic, 0);
    assert.equal(res.rating, 'MISS');
    assert.equal(res.playerDamageDealt, 0);
    assert.ok(res.monsterDamageDealt > 0);
  });

  it('derives spoiler-free damage tiers starting from optimal complexity', () => {
    const tiers = getDamageTiers('O(n)');
    assert.deepEqual(
      tiers.map((t) => [t.complexity, t.rating]),
      [
        ['O(n)', 'CRITICAL'],
        ['O(n log n)', 'SOLID'],
        ['O(n^2)', 'GLANCING'],
        ['O(2^n)', 'WEAK'],
      ]
    );
  });
});

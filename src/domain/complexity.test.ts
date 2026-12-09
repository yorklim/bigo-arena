import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyComplexity,
  classifySpaceComplexity,
  getDamageTiers,
  resolveCombat,
} from './complexity.ts';
import { MONSTERS } from './monsters.ts';
import { PROBLEMS } from './problems.ts';
import type { ExecutionOutcome, OpSample, SpaceSample } from './types.ts';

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

  it('lands OPTIMAL hit equal to boss maxHp with heal on optimal O(n)', () => {
    const outcome: ExecutionOutcome = {
      allPassed: true,
      testResults: [],
      opSamples: [],
      detectedComplexity: 'O(n)',
      stdout: [],
    };
    const res = resolveCombat(outcome, twoSum, mimic);
    assert.equal(res.rating, 'OPTIMAL');
    assert.equal(res.playerDamageDealt, mimic.maxHp);
    assert.equal(res.monsterDamageDealt, 0);
    assert.equal(res.playerHeal, 10);
  });

  it('deals partial SOLID damage and takes counterattack on O(n log n)', () => {
    const outcome: ExecutionOutcome = {
      allPassed: true,
      testResults: [],
      opSamples: [],
      detectedComplexity: 'O(n log n)',
      stdout: [],
    };
    const res = resolveCombat(outcome, twoSum, mimic);
    assert.equal(res.rating, 'SOLID');
    assert.equal(res.playerDamageDealt, Math.round(mimic.maxHp * 0.65));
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
    const res = resolveCombat(outcome, twoSum, mimic);
    assert.equal(res.rating, 'GLANCING');
    assert.equal(res.playerDamageDealt, Math.round(mimic.maxHp * 0.4));
    assert.equal(res.monsterDamageDealt, mimic.attackPower);
  });

  it('deals zero damage and counters on failed tests when damageOnFailedRun is true', () => {
    const outcome: ExecutionOutcome = {
      allPassed: false,
      testResults: [{ name: 'Basic pair', passed: false, expected: [0, 1], actual: [0, 0] }],
      opSamples: [],
      stdout: [],
    };
    const res = resolveCombat(outcome, twoSum, mimic, { damageOnFailedRun: true });
    assert.equal(res.rating, 'MISS');
    assert.equal(res.playerDamageDealt, 0);
    assert.ok(res.monsterDamageDealt > 0);
  });

  it('deals zero damage to the player on failed runs when damageOnFailedRun is false', () => {
    const failedTests: ExecutionOutcome = {
      allPassed: false,
      testResults: [{ name: 'Basic pair', passed: false, expected: [0, 1], actual: [0, 0] }],
      opSamples: [],
      stdout: [],
    };
    const syntaxCrash: ExecutionOutcome = {
      allPassed: false,
      testResults: [],
      compileError: 'SyntaxError: invalid syntax',
      opSamples: [],
      stdout: [],
    };
    const resFail = resolveCombat(failedTests, twoSum, mimic, { damageOnFailedRun: false });
    const resCrash = resolveCombat(syntaxCrash, twoSum, mimic, { damageOnFailedRun: false });
    assert.equal(resFail.monsterDamageDealt, 0);
    assert.equal(resCrash.monsterDamageDealt, 0);
  });

  it('derives spoiler-free damage tiers starting from optimal complexity', () => {
    const tiers = getDamageTiers('O(n)');
    assert.deepEqual(
      tiers.map((t) => [t.complexity, t.rating]),
      [
        ['O(n)', 'OPTIMAL'],
        ['O(n log n)', 'SOLID'],
        ['O(n^2)', 'GLANCING'],
        ['O(2^n)', 'WEAK'],
      ]
    );
  });

  it('classifies O(1), O(log n), and O(n) space samples and awards Space Mastery bonus', () => {
    const constSpace: SpaceSample[] = [
      { n: 64, bytes: 0, maxDepth: 1 },
      { n: 192, bytes: 0, maxDepth: 1 },
      { n: 512, bytes: 128, maxDepth: 1 },
    ];
    const logSpace: SpaceSample[] = [
      { n: 64, bytes: 288, maxDepth: 9 },
      { n: 192, bytes: 288, maxDepth: 10 },
      { n: 512, bytes: 864, maxDepth: 12 },
    ];
    const linearSpace: SpaceSample[] = [
      { n: 64, bytes: 600, maxDepth: 1 },
      { n: 192, bytes: 3256, maxDepth: 1 },
      { n: 512, bytes: 14648, maxDepth: 1 },
    ];

    assert.equal(classifySpaceComplexity(constSpace), 'O(1)');
    assert.equal(classifySpaceComplexity(logSpace), 'O(log n)');
    assert.equal(classifySpaceComplexity(linearSpace), 'O(n)');

    const dragon = MONSTERS.find((m) => m.id === 'memo-dragon')!;
    const robber = PROBLEMS['house-robber'];

    const optimalBoth = resolveCombat(
      {
        allPassed: true,
        testResults: [],
        opSamples: [],
        detectedComplexity: 'O(n)',
        detectedSpaceComplexity: 'O(1)',
        stdout: [],
      },
      robber,
      dragon
    );
    assert.equal(optimalBoth.spaceMastery, true);
    assert.equal(optimalBoth.playerHeal, 15);

    const suboptimalSpace = resolveCombat(
      {
        allPassed: true,
        testResults: [],
        opSamples: [],
        detectedComplexity: 'O(n)',
        detectedSpaceComplexity: 'O(n)',
        stdout: [],
      },
      robber,
      dragon
    );
    assert.equal(suboptimalSpace.spaceMastery, false);
    assert.equal(suboptimalSpace.playerHeal, 10);
  });
});

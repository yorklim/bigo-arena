import type {
  CombatResolution,
  ComplexityClass,
  ExecutionOutcome,
  Monster,
  OpSample,
  Problem,
} from './types.ts';

export const COMPLEXITY_ORDER: ComplexityClass[] = [
  'O(1)',
  'O(log n)',
  'O(n)',
  'O(n log n)',
  'O(n^2)',
  'O(2^n)',
];

export const COMPLEXITY_RANK: Record<ComplexityClass, number> = {
  'O(1)': 0,
  'O(log n)': 1,
  'O(n)': 2,
  'O(n log n)': 3,
  'O(n^2)': 4,
  'O(2^n)': 5,
};

export interface DamageTierPreview {
  complexity: ComplexityClass;
  rating: 'CRITICAL' | 'SOLID' | 'GLANCING' | 'WEAK';
  effect: string;
}

export function getDamageTiers(optimal: ComplexityClass): DamageTierPreview[] {
  const optimalRank = COMPLEXITY_RANK[optimal];
  return COMPLEXITY_ORDER.slice(optimalRank).map((complexity) => {
    const gap = COMPLEXITY_RANK[complexity] - optimalRank;
    if (gap === 0) {
      return { complexity, rating: 'CRITICAL', effect: 'Lethal damage + 10 HP heal' };
    }
    if (gap === 1) {
      return { complexity, rating: 'SOLID', effect: '60% boss HP + light counterattack' };
    }
    if (gap === 2) {
      return { complexity, rating: 'GLANCING', effect: '35% boss HP + full counterattack' };
    }
    return { complexity, rating: 'WEAK', effect: '20% boss HP + heavy counterattack' };
  });
}

export interface ClassificationResult {
  complexity: ComplexityClass;
  confidence: number;
  exponent: number;
}

export function complexityBasis(cls: ComplexityClass, n: number): number {
  const safeN = Math.max(n, 2);
  switch (cls) {
    case 'O(1)':
      return 1;
    case 'O(log n)':
      return Math.log2(safeN);
    case 'O(n)':
      return safeN;
    case 'O(n log n)':
      return safeN * Math.log2(safeN);
    case 'O(n^2)':
      return safeN * safeN;
    case 'O(2^n)':
      return Math.pow(2, Math.min(safeN, 32));
  }
}

export function classifyComplexity(samples: OpSample[]): ClassificationResult {
  const capped = samples.find((p) => p.capped);
  const valid = samples.filter((p) => !p.capped && Number.isFinite(p.ops) && p.ops >= 0);

  if (capped) {
    if (capped.n <= 40 || valid.length < 2) {
      return { complexity: 'O(2^n)', confidence: 0.96, exponent: 4 };
    }
    const sortedValid = [...valid].sort((a, b) => a.n - b.n);
    const firstValid = sortedValid[0];
    const lastValid = sortedValid[sortedValid.length - 1];
    const validAlpha =
      Math.log(Math.max(lastValid.ops, 1) / Math.max(firstValid.ops, 1)) /
      Math.log(lastValid.n / Math.max(firstValid.n, 1));
    if (validAlpha >= 1.65) {
      return { complexity: 'O(n^2)', confidence: 0.94, exponent: validAlpha };
    }
  }

  if (valid.length < 2) {
    return { complexity: 'O(n)', confidence: 0.5, exponent: 1 };
  }

  const sorted = [...valid].sort((a, b) => a.n - b.n);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const nRatio = last.n / Math.max(first.n, 1);
  const opRatio = Math.max(last.ops, 1) / Math.max(first.ops, 1);
  const exponent = nRatio > 1.05 ? Math.log(opRatio) / Math.log(nRatio) : 0;

  if (last.n <= 40 && nRatio <= 3 && opRatio >= 18) {
    return { complexity: 'O(2^n)', confidence: 0.98, exponent };
  }
  if (nRatio >= 4 && opRatio <= 1.1) {
    return { complexity: 'O(1)', confidence: 0.96, exponent };
  }
  if (nRatio >= 4 && exponent < 0.35) {
    return { complexity: 'O(log n)', confidence: 0.96, exponent };
  }
  if (exponent >= 1.65) {
    return { complexity: 'O(n^2)', confidence: 0.95, exponent };
  }

  const candidates: ComplexityClass[] = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n^2)'];
  let bestClass: ComplexityClass = 'O(n)';
  let bestErr = Number.POSITIVE_INFINITY;
  let secondErr = Number.POSITIVE_INFINITY;

  for (const cls of candidates) {
    let sumR = 0;
    let sumR2 = 0;
    const ratios: number[] = [];

    for (const p of sorted) {
      const r = complexityBasis(cls, p.n) / Math.max(p.ops, 1);
      ratios.push(r);
      sumR += r;
      sumR2 += r * r;
    }

    if (sumR2 === 0) continue;
    const a = sumR / sumR2;
    let mse = 0;
    for (const r of ratios) {
      const diff = a * r - 1;
      mse += diff * diff;
    }
    mse /= ratios.length;

    if (mse < bestErr) {
      secondErr = bestErr;
      bestErr = mse;
      bestClass = cls;
    } else if (mse < secondErr) {
      secondErr = mse;
    }
  }

  const confidence = Math.max(
    0.6,
    Math.min(0.99, 1 - Math.sqrt(bestErr) * 0.7 + (secondErr - bestErr) * 0.15)
  );
  return { complexity: bestClass, confidence, exponent };
}

export function resolveCombat(
  outcome: ExecutionOutcome,
  problem: Problem,
  monster: Monster,
  currentStreak: number
): CombatResolution {
  const optimal = problem.optimalComplexity;

  if (outcome.compileError) {
    const dmg = Math.round(monster.attackPower * 0.8);
    return {
      rating: 'MISS',
      playerDamageDealt: 0,
      monsterDamageDealt: dmg,
      playerHeal: 0,
      optimalComplexity: optimal,
      summary: 'Spell Backfired (Syntax or Runtime Error)',
      detail: `${monster.name} exploits the crash and strikes for ${dmg} HP.`,
    };
  }

  if (outcome.timedOut && !outcome.allPassed) {
    const dmg = Math.round(monster.attackPower * 1.15);
    return {
      rating: 'MISS',
      playerDamageDealt: 0,
      monsterDamageDealt: dmg,
      playerHeal: 0,
      optimalComplexity: optimal,
      summary: 'Time Limit Exceeded',
      detail: `${monster.name} lands a ${dmg} HP strike while your loop stalls.`,
    };
  }

  if (!outcome.allPassed) {
    const passed = outcome.testResults.filter((t) => t.passed).length;
    const total = outcome.testResults.length;
    const dmg = Math.round(monster.attackPower * 0.85);
    return {
      rating: 'MISS',
      playerDamageDealt: 0,
      monsterDamageDealt: dmg,
      playerHeal: 0,
      optimalComplexity: optimal,
      summary: `Attack Missed (${passed}/${total} tests passed)`,
      detail: `${monster.name} dodges the flawed logic and counters for ${dmg} HP.`,
    };
  }

  const detected = outcome.detectedComplexity ?? optimal;
  const gap = Math.max(0, COMPLEXITY_RANK[detected] - COMPLEXITY_RANK[optimal]);

  if (gap === 0) {
    const streakBonus = Math.min(20, currentStreak * 5);
    const dmg = monster.maxHp + streakBonus;
    const heal = 10;
    return {
      rating: 'CRITICAL',
      playerDamageDealt: dmg,
      monsterDamageDealt: 0,
      playerHeal: heal,
      detectedComplexity: detected,
      optimalComplexity: optimal,
      summary: `CRITICAL HIT. Optimal ${detected}`,
      detail: `Dealt ${dmg} lethal damage and recovered +${heal} HP.`,
    };
  }

  if (gap === 1) {
    const dmg = Math.round(monster.maxHp * 0.6);
    const counter = Math.round(monster.attackPower * 0.65);
    return {
      rating: 'SOLID',
      playerDamageDealt: dmg,
      monsterDamageDealt: counter,
      playerHeal: 0,
      detectedComplexity: detected,
      optimalComplexity: optimal,
      summary: `SOLID HIT (${detected} vs optimal ${optimal})`,
      detail: `Dealt ${dmg} damage. ${monster.name} counters for ${counter} HP.`,
    };
  }

  if (gap === 2) {
    const dmg = Math.round(monster.maxHp * 0.35);
    const counter = monster.attackPower;
    return {
      rating: 'GLANCING',
      playerDamageDealt: dmg,
      monsterDamageDealt: counter,
      playerHeal: 0,
      detectedComplexity: detected,
      optimalComplexity: optimal,
      summary: `GLANCING BLOW (${detected} Brute Force)`,
      detail: `Dealt ${dmg} damage. ${monster.name} counters for ${counter} HP.`,
    };
  }

  const dmg = Math.round(monster.maxHp * 0.2);
  const counter = Math.round(monster.attackPower * 1.25);
  return {
    rating: 'WEAK',
    playerDamageDealt: dmg,
    monsterDamageDealt: counter,
    playerHeal: 0,
    detectedComplexity: detected,
    optimalComplexity: optimal,
    summary: `WEAK STRIKE (${detected})`,
    detail: `Dealt ${dmg} damage. ${monster.name} punishes with ${counter} HP.`,
  };
}

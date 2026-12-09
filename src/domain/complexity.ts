import type {
  CombatResolution,
  ComplexityClass,
  ExecutionOutcome,
  Monster,
  OpSample,
  Problem,
  SpaceSample,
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
  rating: 'OPTIMAL' | 'SOLID' | 'GLANCING' | 'WEAK';
  effect: string;
}

export function getDamageTiers(optimal: ComplexityClass): DamageTierPreview[] {
  const optimalRank = COMPLEXITY_RANK[optimal];
  return COMPLEXITY_ORDER.slice(optimalRank).map((complexity) => {
    const gap = COMPLEXITY_RANK[complexity] - optimalRank;
    if (gap === 0) {
      return { complexity, rating: 'OPTIMAL', effect: '100% boss HP + 10 HP heal' };
    }
    if (gap === 1) {
      return { complexity, rating: 'SOLID', effect: '65% boss HP + light counterattack' };
    }
    if (gap === 2) {
      return { complexity, rating: 'GLANCING', effect: '40% boss HP + full counterattack' };
    }
    return { complexity, rating: 'WEAK', effect: '25% boss HP + heavy counterattack' };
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

function classifySpaceCurve(ns: number[], vals: number[]): ComplexityClass {
  const firstN = Math.max(ns[0], 1);
  const lastN = Math.max(ns[ns.length - 1], 2);
  const firstV = Math.max(vals[0], 1);
  const lastV = Math.max(vals[vals.length - 1], 1);
  const nRatio = lastN / firstN;
  const vRatio = lastV / firstV;

  if (nRatio <= 1.05 || vRatio <= 1.25) return 'O(1)';
  const alpha = Math.log(vRatio) / Math.log(nRatio);
  if (alpha < 0.45) return 'O(log n)';
  if (alpha >= 1.65) return 'O(n^2)';
  return 'O(n)';
}

export function classifySpaceComplexity(samples: SpaceSample[]): ComplexityClass {
  if (samples.length < 2) return 'O(1)';
  const sorted = [...samples].sort((a, b) => a.n - b.n);
  const ns = sorted.map((s) => s.n);
  const bytesVals = sorted.map((s) => s.bytes);
  const depthVals = sorted.map((s) => s.maxDepth);

  const nDelta = Math.max(1, ns[ns.length - 1] - ns[0]);
  const maxBytes = Math.max(...bytesVals);
  const bytesDelta = Math.max(0, bytesVals[bytesVals.length - 1] - bytesVals[0]);
  const bytesPerEl = bytesDelta / nDelta;

  let heapCls: ComplexityClass;
  if (maxBytes < 1200 || bytesDelta < 1024) {
    heapCls = 'O(1)';
  } else if (bytesPerEl < 2.5) {
    heapCls = 'O(log n)';
  } else {
    heapCls = classifySpaceCurve(ns, bytesVals);
  }

  const depthSpan = Math.max(...depthVals) - Math.min(...depthVals);
  const stackCls: ComplexityClass =
    depthSpan <= 1 ? 'O(1)' : classifySpaceCurve(ns, depthVals);

  return COMPLEXITY_RANK[heapCls] >= COMPLEXITY_RANK[stackCls] ? heapCls : stackCls;
}

export interface CombatOptions {
  damageOnFailedRun?: boolean;
}

export function resolveCombat(
  outcome: ExecutionOutcome,
  problem: Problem,
  monster: Monster,
  options: CombatOptions = {}
): CombatResolution {
  const optimal = problem.optimalComplexity;
  const optimalSpace = problem.optimalSpaceComplexity;
  const takeFailDamage = options.damageOnFailedRun ?? true;

  if (outcome.compileError) {
    const dmg = takeFailDamage ? Math.round(monster.attackPower * 0.8) : 0;
    return {
      rating: 'MISS',
      playerDamageDealt: 0,
      monsterDamageDealt: dmg,
      playerHeal: 0,
      optimalComplexity: optimal,
      optimalSpaceComplexity: optimalSpace,
      spaceMastery: false,
      summary: 'Spell Backfired (Syntax or Runtime Error)',
      detail: takeFailDamage
        ? `${monster.name} exploits the crash and strikes for ${dmg} HP.`
        : 'Failed-run damage is off. Fix the error and attack again (0 HP lost).',
    };
  }

  if (outcome.timedOut && !outcome.allPassed) {
    const dmg = takeFailDamage ? Math.round(monster.attackPower * 1.15) : 0;
    return {
      rating: 'MISS',
      playerDamageDealt: 0,
      monsterDamageDealt: dmg,
      playerHeal: 0,
      optimalComplexity: optimal,
      optimalSpaceComplexity: optimalSpace,
      spaceMastery: false,
      summary: 'Time Limit Exceeded',
      detail: takeFailDamage
        ? `${monster.name} lands a ${dmg} HP strike while your loop stalls.`
        : 'Failed-run damage is off. Tighten the loop and attack again (0 HP lost).',
    };
  }

  if (!outcome.allPassed) {
    const passed = outcome.testResults.filter((t) => t.passed).length;
    const total = outcome.testResults.length;
    const dmg = takeFailDamage ? Math.round(monster.attackPower * 0.85) : 0;
    return {
      rating: 'MISS',
      playerDamageDealt: 0,
      monsterDamageDealt: dmg,
      playerHeal: 0,
      optimalComplexity: optimal,
      optimalSpaceComplexity: optimalSpace,
      spaceMastery: false,
      summary: `Attack Missed (${passed}/${total} tests passed)`,
      detail: takeFailDamage
        ? `${monster.name} dodges the flawed logic and counters for ${dmg} HP.`
        : 'Failed-run damage is off. Review failing test cases and retry (0 HP lost).',
    };
  }

  const detected = outcome.detectedComplexity ?? optimal;
  const detectedSpace = outcome.detectedSpaceComplexity;
  const spaceMastery =
    detectedSpace != null && COMPLEXITY_RANK[detectedSpace] <= COMPLEXITY_RANK[optimalSpace];
  const spaceShield = (raw: number) => (spaceMastery ? Math.max(1, Math.round(raw * 0.75)) : raw);
  const spaceNote =
    detectedSpace == null
      ? ''
      : spaceMastery
        ? ` Space ${detectedSpace} mastery active.`
        : ` Space ${detectedSpace} vs optimal ${optimalSpace}.`;

  const gap = Math.max(0, COMPLEXITY_RANK[detected] - COMPLEXITY_RANK[optimal]);

  if (gap === 0) {
    const dmg = monster.maxHp;
    const heal = spaceMastery ? 15 : 10;
    return {
      rating: 'OPTIMAL',
      playerDamageDealt: dmg,
      monsterDamageDealt: 0,
      playerHeal: heal,
      detectedComplexity: detected,
      optimalComplexity: optimal,
      detectedSpaceComplexity: detectedSpace,
      optimalSpaceComplexity: optimalSpace,
      spaceMastery,
      summary: spaceMastery
        ? `OPTIMAL HIT. Time ${detected}, Space ${detectedSpace}`
        : `OPTIMAL HIT. Time ${detected}`,
      detail: `Dealt ${dmg} damage and recovered +${heal} HP.${spaceNote}`,
    };
  }

  if (gap === 1) {
    const dmg = Math.round(monster.maxHp * 0.65);
    const counter = spaceShield(Math.round(monster.attackPower * 0.6));
    return {
      rating: 'SOLID',
      playerDamageDealt: dmg,
      monsterDamageDealt: counter,
      playerHeal: 0,
      detectedComplexity: detected,
      optimalComplexity: optimal,
      detectedSpaceComplexity: detectedSpace,
      optimalSpaceComplexity: optimalSpace,
      spaceMastery,
      summary: `SOLID HIT (Time ${detected} vs optimal ${optimal})`,
      detail: `Dealt ${dmg} damage and took ${counter} HP counterattack.${spaceNote}`,
    };
  }

  if (gap === 2) {
    const dmg = Math.round(monster.maxHp * 0.4);
    const counter = spaceShield(monster.attackPower);
    return {
      rating: 'GLANCING',
      playerDamageDealt: dmg,
      monsterDamageDealt: counter,
      playerHeal: 0,
      detectedComplexity: detected,
      optimalComplexity: optimal,
      detectedSpaceComplexity: detectedSpace,
      optimalSpaceComplexity: optimalSpace,
      spaceMastery,
      summary: `GLANCING BLOW (Time ${detected} Brute Force)`,
      detail: `Dealt ${dmg} damage and took ${counter} HP counterattack.${spaceNote}`,
    };
  }

  const dmg = Math.round(monster.maxHp * 0.25);
  const counter = spaceShield(Math.round(monster.attackPower * 1.25));
  return {
    rating: 'WEAK',
    playerDamageDealt: dmg,
    monsterDamageDealt: counter,
    playerHeal: 0,
    detectedComplexity: detected,
    optimalComplexity: optimal,
    detectedSpaceComplexity: detectedSpace,
    optimalSpaceComplexity: optimalSpace,
    spaceMastery,
    summary: `WEAK STRIKE (Time ${detected})`,
    detail: `Dealt ${dmg} damage and took ${counter} HP counterattack.${spaceNote}`,
  };
}

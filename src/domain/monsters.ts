import type { DataStructureType, Monster } from './types';

export const DATA_STRUCTURE_META: Record<
  DataStructureType,
  { label: string; shortLabel: string; color: string; badgeClass: string; description: string }
> = {
  array: {
    label: 'Arrays & Binary Search',
    shortLabel: 'Array',
    color: '#2dd4bf',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    description: 'Sorted search spaces where halving beats linear scans.',
  },
  hashmap: {
    label: 'Hash Maps',
    shortLabel: 'Hash Map',
    color: '#fbbf24',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    description: 'O(1) lookups that shatter quadratic nested loops.',
  },
  stack: {
    label: 'Monotonic Stacks',
    shortLabel: 'Stack',
    color: '#38bdf8',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    description: 'LIFO sweeps that resolve waiting elements in one pass.',
  },
  tree: {
    label: 'Binary Trees',
    shortLabel: 'Tree',
    color: '#a78bfa',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    description: 'Bottom-up traversals that eliminate redundant subtree visits.',
  },
  dp: {
    label: 'Dynamic Programming',
    shortLabel: 'DP',
    color: '#fb7185',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    description: 'Cached states that crush exponential recursion.',
  },
};

export const MONSTERS: Monster[] = [
  {
    id: 'stride-wraith',
    name: 'Stride Wraith',
    title: 'Sorted Corridor Phantom',
    dataStructure: 'array',
    spriteKey: 'stride-wraith',
    problemId: 'binary-search',
    maxHp: 90,
    attackPower: 16,
    turnSeconds: 180,
    accentColor: '#2dd4bf',
    lore: 'Outruns linear scanners down sorted halls. Halve its search interval to strike cleanly.',
    weaknessLabel: 'Weak to O(log n)',
  },
  {
    id: 'hash-mimic',
    name: 'Hash Mimic',
    title: 'Bucket-Hoarding Chest',
    dataStructure: 'hashmap',
    spriteKey: 'hash-mimic',
    problemId: 'two-sum',
    maxHp: 100,
    attackPower: 18,
    turnSeconds: 210,
    accentColor: '#fbbf24',
    lore: 'Hides paired complements inside key-value vaults. Nested loops barely dent its lid.',
    weaknessLabel: 'Weak to O(n)',
  },
  {
    id: 'monotonic-gargoyle',
    name: 'Monotonic Gargoyle',
    title: 'Thermal Spire Guardian',
    dataStructure: 'stack',
    spriteKey: 'monotonic-gargoyle',
    problemId: 'daily-temperatures',
    maxHp: 115,
    attackPower: 20,
    turnSeconds: 240,
    accentColor: '#38bdf8',
    lore: 'Waits atop cooling forecasts. A monotonic stack resolves its future in one sweep.',
    weaknessLabel: 'Weak to O(n)',
  },
  {
    id: 'root-sentinel',
    name: 'Root Sentinel',
    title: 'Canopy Balance Warden',
    dataStructure: 'tree',
    spriteKey: 'root-sentinel',
    problemId: 'balanced-tree',
    maxHp: 115,
    attackPower: 20,
    turnSeconds: 240,
    accentColor: '#a78bfa',
    lore: 'Baits travelers into recomputing subtree heights from the top down. Prune bottom up.',
    weaknessLabel: 'Weak to O(n)',
  },
  {
    id: 'memo-dragon',
    name: 'Memoization Dragon',
    title: 'Subproblem Hoarder',
    dataStructure: 'dp',
    spriteKey: 'memo-dragon',
    problemId: 'house-robber',
    maxHp: 125,
    attackPower: 24,
    turnSeconds: 270,
    accentColor: '#fb7185',
    lore: 'Incinerates unmemoized recursion. Fold overlapping states into linear DP.',
    weaknessLabel: 'Weak to O(n)',
  },
];

export function buildRandomGauntlet(
  count = 4,
  rng: () => number = Math.random
): Monster[] {
  const arr = [...MONSTERS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, Math.min(count, arr.length)).sort((a, b) => a.maxHp - b.maxHp);
}

export function buildDataStructureHunt(ds: DataStructureType): Monster[] {
  return MONSTERS.filter((m) => m.dataStructure === ds);
}

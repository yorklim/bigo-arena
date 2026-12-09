export type ComplexityClass =
  | 'O(1)'
  | 'O(log n)'
  | 'O(n)'
  | 'O(n log n)'
  | 'O(n^2)'
  | 'O(2^n)';

export type DataStructureType = 'array' | 'hashmap' | 'stack' | 'tree' | 'dp';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type GameMode = 'random-gauntlet' | 'ds-hunt' | 'duel';

export type BenchmarkGenerator =
  | 'binary-search'
  | 'two-sum'
  | 'daily-temperatures'
  | 'balanced-tree'
  | 'house-robber';

export interface HintTier {
  level: 1 | 2 | 3;
  title: string;
  hpCost: number;
  text: string;
}

export interface TestCase {
  name: string;
  args: unknown[];
  expected: unknown;
  compareMode?: 'deep' | 'unordered-array';
}

export interface Problem {
  id: string;
  title: string;
  difficulty: Difficulty;
  dataStructure: DataStructureType;
  functionName: string;
  inputKind: 'standard' | 'tree';
  description: string;
  examples: { input: string; output: string; explanation?: string }[];
  constraints: string[];
  optimalComplexity: ComplexityClass;
  optimalSpaceComplexity: ComplexityClass;
  starterPython: string;
  testCases: TestCase[];
  benchmark: {
    generator: BenchmarkGenerator;
    sizes: number[];
    linearFallbackSizes?: number[];
  };
  hints: [HintTier, HintTier, HintTier];
}

export interface ReferenceSolution {
  code: string;
  summary: string;
}

export interface Monster {
  id: string;
  name: string;
  title: string;
  dataStructure: DataStructureType;
  spriteKey:
    | 'stride-wraith'
    | 'hash-mimic'
    | 'monotonic-gargoyle'
    | 'root-sentinel'
    | 'memo-dragon';
  problemId: string;
  maxHp: number;
  attackPower: number;
  turnSeconds: number;
  accentColor: string;
  lore: string;
  weaknessLabel: string;
  referenceSolution: ReferenceSolution;
}

export interface OpSample {
  n: number;
  ops: number;
  capped?: boolean;
}

export interface SpaceSample {
  n: number;
  bytes: number;
  maxDepth: number;
}

export interface TestCaseResult {
  name: string;
  passed: boolean;
  expected: unknown;
  actual: unknown;
  error?: string;
}

export interface ExecutionOutcome {
  allPassed: boolean;
  testResults: TestCaseResult[];
  compileError?: string;
  timedOut?: boolean;
  opSamples: OpSample[];
  spaceSamples?: SpaceSample[];
  detectedComplexity?: ComplexityClass;
  detectedSpaceComplexity?: ComplexityClass;
  fitConfidence?: number;
  stdout: string[];
}

export type HitRating = 'OPTIMAL' | 'SOLID' | 'GLANCING' | 'WEAK' | 'MISS';

export interface CombatResolution {
  rating: HitRating;
  playerDamageDealt: number;
  monsterDamageDealt: number;
  playerHeal: number;
  detectedComplexity?: ComplexityClass;
  optimalComplexity: ComplexityClass;
  detectedSpaceComplexity?: ComplexityClass;
  optimalSpaceComplexity: ComplexityClass;
  spaceMastery: boolean;
  summary: string;
  detail: string;
}

export interface AttemptRecord {
  monsterId: string;
  dataStructure: DataStructureType;
  problemId: string;
  rating: HitRating;
  detectedComplexity: ComplexityClass | null;
  optimalComplexity: ComplexityClass;
  detectedSpaceComplexity: ComplexityClass | null;
  optimalSpaceComplexity: ComplexityClass;
  damageDealt: number;
  damageTaken: number;
}

export interface BattleLogEntry {
  id: string;
  turn: number;
  kind: 'player-hit' | 'monster-hit' | 'hint' | 'timeout' | 'system' | 'victory';
  message: string;
  detail?: string;
}

export interface RunState {
  mode: GameMode;
  modeLabel: string;
  queue: Monster[];
  roundIndex: number;
  playerHp: number;
  playerMaxHp: number;
  damageOnFailedRun: boolean;
  monstersDefeated: number;
  optimalHits: number;
  hintsUsed: number;
  timeoutsTaken: number;
  hpLostToHints: number;
  hpLostToTimers: number;
  defeatedNames: string[];
  attempts: AttemptRecord[];
}

export type EncounterStatus = 'idle' | 'running' | 'monster_down';

export interface EncounterState {
  monster: Monster;
  problem: Problem;
  monsterHp: number;
  turn: number;
  secondsLeft: number;
  paused: boolean;
  status: EncounterStatus;
  unlockedHints: (1 | 2 | 3)[];
  lastTimeoutTurn: number | null;
  lastOutcome: ExecutionOutcome | null;
  lastResolution: CombatResolution | null;
  log: BattleLogEntry[];
}

export type GameState =
  | { phase: 'title' }
  | { phase: 'fighting'; run: RunState; encounter: EncounterState }
  | { phase: 'finished'; outcome: 'victory' | 'defeat'; run: RunState };

export type GameEvent =
  | {
      type: 'START_RUN';
      mode: GameMode;
      modeLabel: string;
      queue: Monster[];
      damageOnFailedRun?: boolean;
    }
  | { type: 'TICK_SECOND' }
  | { type: 'TOGGLE_PAUSE' }
  | { type: 'SET_PAUSED'; paused: boolean }
  | { type: 'TOGGLE_FAIL_DAMAGE' }
  | { type: 'UNLOCK_HINT'; level: 1 | 2 | 3 }
  | { type: 'ATTACK_STARTED' }
  | { type: 'ATTACK_RESOLVED'; outcome: ExecutionOutcome }
  | { type: 'NEXT_ENCOUNTER' }
  | { type: 'RETURN_TO_TITLE' };

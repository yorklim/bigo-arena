import { z } from 'zod';

const complexitySchema = z.enum([
  'O(1)',
  'O(log n)',
  'O(n)',
  'O(n log n)',
  'O(n^2)',
  'O(2^n)',
]);

const dataStructureSchema = z.enum(['array', 'hashmap', 'stack', 'tree', 'dp']);

const hitRatingSchema = z.enum(['CRITICAL', 'SOLID', 'GLANCING', 'WEAK', 'MISS']);

export const attemptInputSchema = z.object({
  monsterId: z.string().min(1).max(64),
  dataStructure: dataStructureSchema,
  problemId: z.string().min(1).max(64),
  rating: hitRatingSchema,
  detectedComplexity: complexitySchema.nullable(),
  optimalComplexity: complexitySchema,
  detectedSpaceComplexity: complexitySchema.nullable().optional().default(null),
  optimalSpaceComplexity: complexitySchema.optional().default('O(n)'),
  damageDealt: z.number().int().min(0).max(10000),
  damageTaken: z.number().int().min(0).max(10000),
});

export const saveRunPayloadSchema = z.object({
  mode: z.enum(['random-gauntlet', 'ds-hunt', 'duel']),
  modeLabel: z.string().min(1).max(80),
  outcome: z.enum(['victory', 'defeat']),
  monstersDefeated: z.number().int().min(0).max(1000),
  criticalHits: z.number().int().min(0).max(1000),
  hintsUsed: z.number().int().min(0).max(1000),
  timeoutsTaken: z.number().int().min(0).max(1000),
  hpLostToHints: z.number().int().min(0).max(10000),
  hpLostToTimers: z.number().int().min(0).max(10000),
  remainingHp: z.number().int().min(0).max(100),
  bestStreak: z.number().int().min(0).max(1000),
  attempts: z.array(attemptInputSchema).max(200),
});

export type SaveRunPayload = z.infer<typeof saveRunPayloadSchema>;

import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const runs = sqliteTable('runs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  mode: text('mode').notNull(),
  modeLabel: text('mode_label').notNull(),
  outcome: text('outcome').notNull(),
  monstersDefeated: integer('monsters_defeated').notNull(),
  criticalHits: integer('critical_hits').notNull(),
  hintsUsed: integer('hints_used').notNull(),
  timeoutsTaken: integer('timeouts_taken').notNull(),
  hpLostToHints: integer('hp_lost_to_hints').notNull(),
  hpLostToTimers: integer('hp_lost_to_timers').notNull(),
  remainingHp: integer('remaining_hp').notNull(),
  bestStreak: integer('best_streak').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export const attempts = sqliteTable('attempts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  runId: integer('run_id')
    .notNull()
    .references(() => runs.id, { onDelete: 'cascade' }),
  monsterId: text('monster_id').notNull(),
  dataStructure: text('data_structure').notNull(),
  problemId: text('problem_id').notNull(),
  rating: text('rating').notNull(),
  detectedComplexity: text('detected_complexity'),
  optimalComplexity: text('optimal_complexity').notNull(),
  detectedSpaceComplexity: text('detected_space_complexity'),
  optimalSpaceComplexity: text('optimal_space_complexity').notNull().default('O(n)'),
  damageDealt: integer('damage_dealt').notNull(),
  damageTaken: integer('damage_taken').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export type RunRow = typeof runs.$inferSelect;
export type AttemptRow = typeof attempts.$inferSelect;

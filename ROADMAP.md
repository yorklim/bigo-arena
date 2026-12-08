# Big-O Arena Roadmap & Backlog

Tracked product changes and engineering issues, grouped into PR-sized milestones.

## Milestone 1. Learning-first combat polish

- [ ] **#1 Toggle damage on failed runs.** Add a battle/menu setting to enable or disable player HP loss on failed test cases and syntax errors (practice mode vs standard mode).
- [ ] **#4 Show optimal solution on failure, timeout, or defeat.** Reveal the reference optimal Python solution (with time and space breakdown) when the player runs out of HP, times out, or chooses to give up so every failed run teaches the pattern.
- [ ] **#6 Tune non-optimal hit exchange.** Non-optimal passing solutions already deal partial damage (`60%`, `35%`, `20%`) and take boss counterattack damage; rebalance exact numbers alongside difficulty scaling (#3) and crit removal (#7).
- [ ] **#7 Remove Crit mechanic for now.** Replace `CRITICAL HIT` and crit-streak bonuses with plain optimal vs suboptimal damage tiers. Reintroduce crits later alongside player levels and level-scaled difficulty.
- [ ] **#10 Combat VFX, attack animations, and arena visual polish.** Upgrade the battle stage with complexity-scaled attack projectiles and slash VFX (sparks for brute force, energy beam/shatter for optimal hits), monster-themed counterattack visuals, floating damage/heal numbers, screen shake, impact shockwaves, delayed HP-bar drain trails, and synthesized hit SFX.
- [ ] **#11 Clear Exit Battle flow.** Replace the subtle `Retreat` button with a clear `Exit Battle` action (with confirmation and option to view the optimal solution before leaving, aligned with #4).

## Milestone 2. Expanded question bank and Story Mode

- [ ] **#3 Expand question bank with difficulty-scaled damage.** Add more Easy, Medium, and Hard problems across every data structure. Scale attack and boss damage by difficulty (easier questions deal and take less damage; harder questions deal and take more).
- [ ] **#8 Story Mode with Data-Structure Maps and Boss Gauntlet.** Add a progressive campaign where each map focuses on one data structure starting with Easy problems and escalating in difficulty. Clearing all Easy data-structure maps unlocks a multi-boss Gauntlet encounter.

## Milestone 3. Accounts and server-authoritative battle sessions

- [ ] **#2 Backend-tracked health and battle sessions.** Move live HP, turn timer start timestamps, and locked hint content out of client React state into a server session cache backed by SQLite (`active_sessions`). Prevents client-side HP/payload spoofing, hides locked hints until unlocked, and lets players resume fights after a browser refresh.
- [ ] **#9 User accounts for stage progression and records.** Add authentication and user-scoped tables in Drizzle/SQLite so Story Mode map unlocks, cleared stages, personal bests, and mastery stats persist per account.

## KIV (Keep in view)

- [ ] **#5 Step-aware contextual hints.** Inspect the player's current code in the editor so unlocking a hint addresses the exact step they are stuck on instead of revealing steps they already solved. Deferred because accurate diagnosis requires an LLM/agent or deeper AST analysis.

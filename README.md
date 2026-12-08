# Big-O Arena

Round-based Python algorithm battle game built with Next.js App Router, Drizzle ORM, SQLite, and Pyodide WebAssembly.

## How combat works

- **Time complexity sets attack damage.** Passing Python code runs across scaling input sizes (`N`) inside a browser Web Worker. Python `sys.settrace` and an AST rewriter for `sorted()`, `.sort()`, and `in list` count exact logical operations `ops(N)` and fit the growth curve to `O(1)`, `O(log n)`, `O(n)`, `O(n log n)`, `O(n^2)`, or `O(2^n)`.
- **Optimal complexity lands a lethal Critical Hit.** Matching the monster's optimal Big-O deals lethal damage and heals `+10 HP`. Slower tiers deal partial damage (`60%`, `35%`, `20%`) and trigger monster counterattacks.
- **Hints cost HP.** Each monster has 3 progressive hints costing `-10`, `-20`, and `-35 HP`.
- **Timer expiry costs HP.** When the round countdown reaches `00:00`, the monster strikes for its attack power and resets the turn clock.
- **Persistent mastery stats.** Completed runs and per-attempt outcomes save to SQLite via `/api/runs` and aggregate per-data-structure Critical Hit rates on `/api/stats`.

## Architecture

```text
src/
├── domain/   Pure TypeScript. Discriminated-union GameState, reduceGame, op-count classifier, monsters, problems.
├── runner/   Client-only CodeRunner interface, Python AST + sys.settrace op counter, Pyodide Web Worker.
├── db/       Drizzle SQLite schema, Zod API boundary validation, mastery stats repository.
├── ui/       Thin React components that render GameState and dispatch GameEvent.
└── app/      Next.js App Router page and typed /api/runs and /api/stats endpoints.
```

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Verify

```bash
npm test        # 28 tests: domain state machine, op-count classifier, in-memory SQLite DB, 11 real Python solutions
npm run typecheck
npm run build
```

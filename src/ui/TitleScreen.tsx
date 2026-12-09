'use client';

import { BarChart3, Dices, Flame, Shield, ShieldAlert, Swords, Timer } from 'lucide-react';
import type { ArenaStatsSummary } from '@/db/repository';
import { DATA_STRUCTURE_META, MONSTERS } from '@/domain/monsters';
import { PROBLEMS } from '@/domain/problems';
import type { DataStructureType, Monster } from '@/domain/types';
import { MonsterSprite } from './MonsterSprite';

interface TitleScreenProps {
  stats: ArenaStatsSummary | null;
  damageOnFailedRun: boolean;
  onToggleDamageOnFailedRun: () => void;
  onStartRandomGauntlet: () => void;
  onStartDataStructureHunt: (ds: DataStructureType) => void;
  onStartDuel: (monster: Monster) => void;
}

const DS_ORDER: DataStructureType[] = ['array', 'hashmap', 'stack', 'tree', 'dp'];

export function TitleScreen({
  stats,
  damageOnFailedRun,
  onToggleDamageOnFailedRun,
  onStartRandomGauntlet,
  onStartDataStructureHunt,
  onStartDuel,
}: TitleScreenProps) {
  return (
    <div className="min-h-screen arena-grid-bg text-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Big-O <span className="text-amber-300">Arena</span>
              </h1>
              <p className="text-xs text-slate-400">
                Python Algorithm Battle RPG • Next.js + SQLite
              </p>
            </div>
          </div>

          {stats && (
            <div className="flex items-center gap-4 text-xs font-mono bg-slate-900/90 border border-slate-800 px-3.5 py-2 rounded-xl">
              <span className="text-slate-400">
                Runs <strong className="text-slate-100">{stats.totalRuns}</strong>
              </span>
              <span className="text-slate-400">
                Wins <strong className="text-emerald-300">{stats.victories}</strong>
              </span>
              <span className="text-slate-400">
                Optimal <strong className="text-amber-300">{stats.totalOptimalHits}</strong>
              </span>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-900/75 p-6 sm:p-8 mb-8">
          <div className="grid lg:grid-cols-[1.4fr_1fr] gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-300 text-xs font-mono mb-4">
                Deterministic Python Op-Counter (Pyodide WebAssembly)
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight mb-3">
                Fight Data-Structure Monsters with{' '}
                <span className="text-amber-300">Optimal Big-O</span>
              </h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6 max-w-2xl">
                Write Python in combat. Attack damage scales with your measured operation growth
                curve <span className="font-mono text-amber-300">ops(N)</span>. Hints cost HP,
                and letting the round timer hit zero triggers a monster strike.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={onStartRandomGauntlet}
                  className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-bold text-sm hover:brightness-110 active:scale-[0.98] transition shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  <Dices className="w-4 h-4" />
                  Start Random 4-Boss Gauntlet
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={damageOnFailedRun}
                  onClick={onToggleDamageOnFailedRun}
                  className={`inline-flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs font-mono font-semibold transition cursor-pointer ${
                    damageOnFailedRun
                      ? 'bg-rose-500/10 border-rose-500/35 text-rose-200 hover:bg-rose-500/15'
                      : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200 hover:bg-emerald-500/15'
                  }`}
                >
                  <Shield className="w-4 h-4 shrink-0" />
                  <span>Failed-Run Damage: {damageOnFailedRun ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 flex gap-3">
                <Flame className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300">
                  <strong className="text-slate-100 block">Time Complexity = Damage</strong>
                  Optimal Big-O deals 100% damage and heals +10 HP. Non-optimal solutions deal
                  partial damage and take a boss counterattack.
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 flex gap-3">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300">
                  <strong className="text-slate-100 block">Hints Cost HP</strong>
                  Unlock 3 progressive hints per monster for -10, -20, or -35 HP.
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 flex gap-3">
                <Timer className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300">
                  <strong className="text-slate-100 block">Timer Expiry Deals Damage</strong>
                  At 00:00 the monster attacks your HP bar and resets the turn clock.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-amber-300" />
              Data Structure Mastery and Targeted Hunts
            </h3>
            <span className="text-xs text-slate-500">Tracked in local SQLite</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {DS_ORDER.map((ds) => {
              const meta = DATA_STRUCTURE_META[ds];
              const m = stats?.mastery.find((row) => row.dataStructure === ds);
              return (
                <button
                  key={ds}
                  onClick={() => onStartDataStructureHunt(ds)}
                  className="text-left rounded-2xl border border-slate-800 bg-slate-900/70 hover:bg-slate-800/80 hover:border-slate-600 p-4 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border ${meta.badgeClass}`}
                    >
                      {meta.shortLabel}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {m && m.totalAttempts > 0 ? `${m.optimalRate}% optimal` : 'Untested'}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-slate-100 mb-1">{meta.label}</div>
                  <p className="text-xs text-slate-400 leading-relaxed">{meta.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Monster Bestiary (1v1 Duels)
            </h3>
            <span className="text-xs text-slate-500">Click any monster to duel directly</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {MONSTERS.map((monster) => {
              const dsMeta = DATA_STRUCTURE_META[monster.dataStructure];
              const prob = PROBLEMS[monster.problemId];
              return (
                <button
                  key={monster.id}
                  onClick={() => onStartDuel(monster)}
                  className="text-left rounded-2xl border border-slate-800 bg-slate-900/65 hover:bg-slate-800/80 hover:border-slate-600 p-4 flex items-center gap-4 transition group cursor-pointer"
                >
                  <MonsterSprite
                    spriteKey={monster.spriteKey}
                    accentColor={monster.accentColor}
                    size={72}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${dsMeta.badgeClass}`}
                      >
                        {dsMeta.shortLabel}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {prob.difficulty}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-slate-100 group-hover:text-amber-300 transition truncate">
                      {monster.name}
                    </div>
                    <div className="text-xs text-slate-400 truncate mb-1">{prob.title}</div>
                    <div className="flex items-center gap-2.5 text-[11px] font-mono">
                      <span className="text-rose-300">{monster.maxHp} HP</span>
                      <span className="text-emerald-300">T:{prob.optimalComplexity}</span>
                      <span className="text-sky-300">S:{prob.optimalSpaceComplexity}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

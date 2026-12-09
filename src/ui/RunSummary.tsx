'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw, Skull, Trophy } from 'lucide-react';
import { PROBLEMS } from '@/domain/problems';
import type { RunState } from '@/domain/types';
import { SolutionRevealPanel } from './SolutionRevealPanel';

interface RunSummaryProps {
  outcome: 'victory' | 'defeat';
  run: RunState;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
  onSaved: () => void;
}

export function RunSummary({
  outcome,
  run,
  onPlayAgain,
  onReturnTitle,
  onSaved,
}: RunSummaryProps) {
  const [saveState, setSaveState] = useState<'saving' | 'saved' | 'error'>('saving');
  const sentRef = useRef(false);

  useEffect(() => {
    if (sentRef.current) return;
    sentRef.current = true;

    fetch('/api/runs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: run.mode,
        modeLabel: run.modeLabel,
        outcome,
        monstersDefeated: run.monstersDefeated,
        optimalHits: run.optimalHits,
        hintsUsed: run.hintsUsed,
        timeoutsTaken: run.timeoutsTaken,
        hpLostToHints: run.hpLostToHints,
        hpLostToTimers: run.hpLostToTimers,
        remainingHp: run.playerHp,
        attempts: run.attempts,
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Save failed');
        setSaveState('saved');
        onSaved();
      })
      .catch(() => setSaveState('error'));
  }, [outcome, run, onSaved]);

  const victory = outcome === 'victory';
  const defeatingMonster = !victory ? run.queue[run.roundIndex] : undefined;
  const defeatingProblem = defeatingMonster ? PROBLEMS[defeatingMonster.problemId] : undefined;

  return (
    <div className="min-h-screen arena-grid-bg flex items-center justify-center p-4">
      <div
        className={`${
          defeatingMonster && defeatingProblem ? 'max-w-2xl' : 'max-w-lg'
        } w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-7 shadow-2xl`}
      >
        <div className="flex flex-col items-center text-center mb-6">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border ${
              victory
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                : 'bg-rose-500/15 border-rose-400/40 text-rose-400'
            }`}
          >
            {victory ? <Trophy className="w-8 h-8" /> : <Skull className="w-8 h-8" />}
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {victory ? 'Gauntlet Conquered' : 'Defeated in the Arena'}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {victory
              ? `Survived with ${run.playerHp}/${run.playerMaxHp} HP.`
              : `HP reached 0 against ${defeatingMonster?.name ?? 'the boss'} after slaying ${run.monstersDefeated} monster${
                  run.monstersDefeated === 1 ? '' : 's'
                }.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-xs text-slate-400">Monsters Defeated</div>
            <div className="text-2xl font-mono font-bold text-slate-100 mt-0.5">
              {run.monstersDefeated}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-xs text-slate-400">Optimal Hits</div>
            <div className="text-2xl font-mono font-bold text-emerald-300 mt-0.5">
              {run.optimalHits}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-xs text-slate-400">HP Spent on Hints</div>
            <div className="text-2xl font-mono font-bold text-amber-300 mt-0.5">
              -{run.hpLostToHints}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-xs text-slate-400">HP Lost to Timers</div>
            <div className="text-2xl font-mono font-bold text-rose-400 mt-0.5">
              -{run.hpLostToTimers}
            </div>
          </div>
        </div>

        {defeatingMonster && defeatingProblem && (
          <div className="mb-5">
            <SolutionRevealPanel
              monsterName={defeatingMonster.name}
              problem={defeatingProblem}
              solution={defeatingMonster.referenceSolution}
              heading={`Optimal Solution vs ${defeatingMonster.name}`}
            />
          </div>
        )}

        <div className="mb-5 text-xs font-mono text-center">
          {saveState === 'saved' && (
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Run recorded to SQLite database
            </span>
          )}
          {saveState === 'saving' && <span className="text-slate-400">Saving run to database...</span>}
          {saveState === 'error' && <span className="text-rose-400">Could not save run to database.</span>}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onPlayAgain}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-bold text-sm hover:brightness-110 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            New Random Run
          </button>
          <button
            onClick={onReturnTitle}
            className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-sm transition cursor-pointer"
          >
            Arena Menu
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { indentWithTab } from '@codemirror/commands';
import { indentOnInput, indentUnit } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { EditorState, Prec } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { keymap } from '@codemirror/view';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Heart,
  Lightbulb,
  Loader2,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Swords,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { getDamageTiers } from '@/domain/complexity';
import { DATA_STRUCTURE_META } from '@/domain/monsters';
import type { EncounterState, GameEvent, RunState } from '@/domain/types';
import { buildCombatVfxEvent, type CombatVfxEvent, type StageShake } from '@/domain/vfx';
import { pythonRunner } from '@/runner/pythonRunner';
import { BattleStageVfx } from './BattleStageVfx';
import { HpBar } from './HpBar';
import { MonsterSprite, PlayerSprite } from './MonsterSprite';
import { OpsCurveChart } from './OpsCurveChart';
import { playCombatSfx } from './sfx';
import { SolutionRevealPanel } from './SolutionRevealPanel';

interface BattleArenaProps {
  run: RunState;
  encounter: EncounterState;
  dispatch: (event: GameEvent) => void;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function BattleArena({ run, encounter, dispatch }: BattleArenaProps) {
  const { monster, problem } = encounter;
  const dsMeta = DATA_STRUCTURE_META[monster.dataStructure];
  const isRunning = encounter.status === 'running';
  const isMonsterDown = encounter.status === 'monster_down';
  const isFinalRound = run.roundIndex >= run.queue.length - 1;

  const [code, setCode] = useState(problem.starterPython);
  const [activeTab, setActiveTab] = useState<'problem' | 'hints' | 'combat'>('problem');
  const [runStatus, setRunStatus] = useState('');
  const [playerAnim, setPlayerAnim] = useState<'idle' | 'hit' | 'attack'>('idle');
  const [monsterAnim, setMonsterAnim] = useState<'idle' | 'hit' | 'attack' | 'defeated'>('idle');
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [activeVfx, setActiveVfx] = useState<CombatVfxEvent | null>(null);
  const [stageShake, setStageShake] = useState<StageShake>('none');
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [showExitSolution, setShowExitSolution] = useState(false);
  const [showTimeoutSolution, setShowTimeoutSolution] = useState(false);
  const pausedBeforeExitRef = useRef(false);
  const wasExitModalOpenRef = useRef(false);
  const arenaContentRef = useRef<HTMLDivElement>(null);
  const exitBtnRef = useRef<HTMLButtonElement>(null);
  const exitDialogRef = useRef<HTMLDivElement>(null);
  const continueBtnRef = useRef<HTMLButtonElement>(null);
  const sfxEnabledRef = useRef(sfxEnabled);
  sfxEnabledRef.current = sfxEnabled;
  const vfxCounterRef = useRef(0);
  const lastHandledLogIdRef = useRef<string | undefined>(undefined);
  const vfxTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const clearVfxTimers = useCallback(() => {
    if (vfxTimerRef.current !== null) {
      window.clearTimeout(vfxTimerRef.current);
      vfxTimerRef.current = null;
    }
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearVfxTimers, [clearVfxTimers]);

  useEffect(() => {
    setCode(problem.starterPython);
    setActiveTab('problem');
    setPlayerAnim('idle');
    setMonsterAnim('idle');
    clearVfxTimers();
    setActiveVfx(null);
    setStageShake('none');
    setExitModalOpen(false);
    setShowExitSolution(false);
    setShowTimeoutSolution(false);
  }, [monster.id, problem.starterPython, run.roundIndex, clearVfxTimers]);

  useEffect(() => {
    if (encounter.lastTimeoutTurn === null) {
      setShowTimeoutSolution(false);
    }
  }, [encounter.lastTimeoutTurn]);

  useEffect(() => {
    const bgEl = arenaContentRef.current;
    if (bgEl) {
      bgEl.inert = exitModalOpen;
    }
    if (exitModalOpen) {
      continueBtnRef.current?.focus();
    } else if (wasExitModalOpenRef.current) {
      exitBtnRef.current?.focus();
    }
    wasExitModalOpenRef.current = exitModalOpen;
  }, [exitModalOpen]);

  const openExitModal = useCallback(() => {
    if (exitModalOpen) return;
    pausedBeforeExitRef.current = encounter.paused;
    setShowExitSolution(false);
    setExitModalOpen(true);
    if (!encounter.paused && encounter.status !== 'monster_down') {
      dispatch({ type: 'SET_PAUSED', paused: true });
    }
  }, [exitModalOpen, encounter.paused, encounter.status, dispatch]);

  const closeExitModal = useCallback(() => {
    setExitModalOpen(false);
    setShowExitSolution(false);
    if (!pausedBeforeExitRef.current && encounter.status !== 'monster_down') {
      dispatch({ type: 'SET_PAUSED', paused: false });
    }
  }, [encounter.status, dispatch]);

  const handleExitDialogKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const dialogEl = exitDialogRef.current;
    if (!dialogEl) return;
    const focusables = Array.from(
      dialogEl.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (e.shiftKey) {
      if (!active || active === first || !dialogEl.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (!active || active === last || !dialogEl.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  }, []);

  useEffect(() => {
    if (encounter.paused || exitModalOpen || encounter.status !== 'idle') return;
    const id = window.setInterval(() => {
      dispatch({ type: 'TICK_SECOND' });
    }, 1000);
    return () => window.clearInterval(id);
  }, [encounter.paused, exitModalOpen, encounter.status, dispatch]);

  const latestLogId = encounter.log[0]?.id;
  const latestLogKind = encounter.log[0]?.kind;
  const lastResolution = encounter.lastResolution;
  useEffect(() => {
    if (!latestLogId || latestLogId === lastHandledLogIdRef.current) return;
    lastHandledLogIdRef.current = latestLogId;
    if (!latestLogKind) return;

    let vfxEvent: CombatVfxEvent | null = null;

    if (latestLogKind === 'system') {
      if (!lastResolution || lastResolution.rating !== 'MISS') return;
      vfxEvent = buildCombatVfxEvent({
        id: ++vfxCounterRef.current,
        kind: 'combat',
        resolution: lastResolution,
        monster,
        monsterDefeated: false,
      });
    } else if (latestLogKind === 'timeout') {
      setMonsterAnim('attack');
      setPlayerAnim('hit');
      vfxEvent = buildCombatVfxEvent({
        id: ++vfxCounterRef.current,
        kind: 'timeout',
        monster,
        playerDamage: monster.attackPower,
      });
    } else if (latestLogKind === 'monster-hit') {
      if (!lastResolution || lastResolution.monsterDamageDealt > 0) {
        setMonsterAnim('attack');
        setPlayerAnim('hit');
      }
      if (lastResolution) {
        vfxEvent = buildCombatVfxEvent({
          id: ++vfxCounterRef.current,
          kind: 'combat',
          resolution: lastResolution,
          monster,
          monsterDefeated: isMonsterDown,
        });
      }
    } else if (latestLogKind === 'hint') {
      setPlayerAnim('hit');
    } else if (latestLogKind === 'player-hit') {
      setPlayerAnim('attack');
      setMonsterAnim('hit');
      if (lastResolution) {
        vfxEvent = buildCombatVfxEvent({
          id: ++vfxCounterRef.current,
          kind: 'combat',
          resolution: lastResolution,
          monster,
          monsterDefeated: isMonsterDown,
        });
      }
    } else if (latestLogKind === 'victory') {
      setPlayerAnim('attack');
      setMonsterAnim('defeated');
      if (lastResolution) {
        vfxEvent = buildCombatVfxEvent({
          id: ++vfxCounterRef.current,
          kind: 'combat',
          resolution: lastResolution,
          monster,
          monsterDefeated: true,
        });
      }
    }

    if (vfxEvent) {
      clearVfxTimers();
      setActiveVfx(vfxEvent);
      setStageShake(vfxEvent.shake);
      const sfxToPlay =
        vfxEvent.isVictory && vfxEvent.attackStyle !== 'optimal_beam'
          ? 'victory'
          : vfxEvent.sfxKind;
      playCombatSfx(sfxToPlay, sfxEnabledRef.current);

      if (vfxEvent.shake !== 'none') {
        shakeTimerRef.current = window.setTimeout(() => {
          setStageShake('none');
          shakeTimerRef.current = null;
        }, 520);
      }

      const eventId = vfxEvent.id;
      vfxTimerRef.current = window.setTimeout(() => {
        setActiveVfx((current) => (current?.id === eventId ? null : current));
        vfxTimerRef.current = null;
      }, 1750);
    }

    const t = window.setTimeout(() => {
      setPlayerAnim('idle');
      setMonsterAnim(isMonsterDown ? 'defeated' : 'idle');
    }, 450);
    return () => window.clearTimeout(t);
  }, [latestLogId, latestLogKind, isMonsterDown, lastResolution, monster, clearVfxTimers]);

  const handleAttack = useCallback(async () => {
    if (encounter.status !== 'idle' || exitModalOpen) return;
    dispatch({ type: 'ATTACK_STARTED' });
    setActiveTab('combat');
    setRunStatus('Running Python tests...');

    const outcome = await pythonRunner.run(code, problem, setRunStatus);
    setRunStatus('');
    dispatch({ type: 'ATTACK_RESOLVED', outcome });
  }, [encounter.status, exitModalOpen, code, problem, dispatch]);

  const handleAttackRef = useRef(handleAttack);
  handleAttackRef.current = handleAttack;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && exitModalOpen) {
        e.preventDefault();
        closeExitModal();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !exitModalOpen) {
        e.preventDefault();
        void handleAttackRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitModalOpen, closeExitModal]);

  const extensions = useMemo(
    () => [
      python(),
      EditorState.tabSize.of(4),
      indentUnit.of('    '),
      indentOnInput(),
      Prec.highest(
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              void handleAttackRef.current();
              return true;
            },
          },
          indentWithTab,
        ])
      ),
    ],
    []
  );
  const damageTiers = useMemo(
    () => getDamageTiers(problem.optimalComplexity),
    [problem.optimalComplexity]
  );
  const isUrgent = encounter.secondsLeft <= 30 && !isMonsterDown;

  return (
    <div className="min-h-screen arena-grid-bg text-slate-100 flex flex-col">
      <div ref={arenaContentRef} className="flex-1 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-950/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              ref={exitBtnRef}
              type="button"
              onClick={openExitModal}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-200 hover:text-white bg-rose-500/15 hover:bg-rose-500/25 px-3 py-1.5 rounded-lg border border-rose-500/40 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Exit Battle
            </button>
            <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-amber-300">
              {run.modeLabel}
            </span>
            <span className="text-xs font-mono text-slate-400">
              Round {run.roundIndex + 1} / {run.queue.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={sfxEnabled}
              onClick={() => setSfxEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold transition cursor-pointer ${
                sfxEnabled
                  ? 'bg-sky-500/10 border-sky-500/35 text-sky-300 hover:bg-sky-500/20'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
              }`}
              title="Toggle synthesized combat sound effects"
            >
              {sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              SFX: {sfxEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={run.damageOnFailedRun}
              onClick={() => dispatch({ type: 'TOGGLE_FAIL_DAMAGE' })}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold transition cursor-pointer ${
                run.damageOnFailedRun
                  ? 'bg-rose-500/10 border-rose-500/35 text-rose-300 hover:bg-rose-500/20'
                  : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/20'
              }`}
              title="Toggle whether failed tests or syntax errors deal HP damage"
            >
              <Shield className="w-3.5 h-3.5" />
              Fail Dmg: {run.damageOnFailedRun ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => dispatch({ type: 'TOGGLE_PAUSE' })}
              disabled={encounter.status !== 'idle'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 disabled:opacity-40 cursor-pointer"
            >
              {encounter.paused ? (
                <Play className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
              {encounter.paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        </div>
      </header>

      <section
        className={`relative border-b border-slate-800 bg-slate-900/55 overflow-x-clip ${
          stageShake === 'heavy'
            ? 'animate-stage-shake-heavy'
            : stageShake === 'light'
              ? 'animate-stage-shake-light'
              : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 py-4 relative">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center">
            <div className="flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
              <PlayerSprite animState={playerAnim} />
              <div className="flex-1 min-w-0">
                <HpBar
                  label="Algorithm Knight"
                  sublabel={`Turn ${encounter.turn} • Python`}
                  current={run.playerHp}
                  max={run.playerMaxHp}
                  color="emerald"
                  resetKey="hero"
                />
              </div>
            </div>

            <div className="flex flex-col items-center justify-center px-2">
              {isMonsterDown ? (
                <button
                  onClick={() => dispatch({ type: 'NEXT_ENCOUNTER' })}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 hover:brightness-110 transition cursor-pointer"
                >
                  {isFinalRound ? 'Claim Victory' : 'Next Encounter'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div
                  className={`flex flex-col items-center px-5 py-2.5 rounded-2xl border ${
                    isUrgent
                      ? 'bg-rose-500/15 border-rose-500/50 text-rose-300 animate-pulse'
                      : encounter.paused
                        ? 'bg-slate-900 border-amber-500/40 text-amber-300'
                        : 'bg-slate-950/90 border-slate-800 text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    <Clock className="w-3 h-3" />
                    {encounter.paused ? 'Paused' : 'Boss Strike In'}
                  </div>
                  <div className="font-mono text-2xl font-bold tracking-wider">
                    {formatClock(encounter.secondsLeft)}
                  </div>
                  <div className="text-[10px] font-mono text-rose-400">
                    00:00 triggers -{monster.attackPower} HP
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-row-reverse items-center gap-4 rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
              <MonsterSprite
                spriteKey={monster.spriteKey}
                accentColor={monster.accentColor}
                animState={monsterAnim}
                size={96}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-end gap-1.5 mb-1">
                  <span
                    className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${dsMeta.badgeClass}`}
                  >
                    {dsMeta.shortLabel}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    ATK {monster.attackPower}
                  </span>
                </div>
                <HpBar
                  label={monster.name}
                  sublabel={monster.weaknessLabel}
                  current={encounter.monsterHp}
                  max={monster.maxHp}
                  color="rose"
                  align="right"
                  resetKey={`${run.roundIndex}-${monster.id}`}
                />
              </div>
            </div>
          </div>

          {activeVfx && <BattleStageVfx key={activeVfx.id} event={activeVfx} />}
        </div>
      </section>

      {encounter.lastTimeoutTurn !== null && !isMonsterDown && (
        <div className="max-w-7xl w-full mx-auto px-4 pt-4">
          <div className="rounded-2xl border border-rose-500/40 bg-rose-950/35 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-rose-100">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  Turn {encounter.lastTimeoutTurn} timer expired. {monster.name} struck for -
                  {monster.attackPower} HP. Study the optimal pattern or strike back.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowTimeoutSolution((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-xs font-semibold transition cursor-pointer"
              >
                {showTimeoutSolution ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    Hide Optimal Solution
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    Reveal Optimal Solution
                  </>
                )}
              </button>
            </div>
            {showTimeoutSolution && (
              <SolutionRevealPanel
                monsterName={monster.name}
                problem={problem}
                solution={monster.referenceSolution}
              />
            )}
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0">
        <div className="lg:col-span-5 flex flex-col rounded-2xl border border-slate-800 bg-slate-900/75 overflow-hidden max-h-[660px]">
          <div className="flex border-b border-slate-800 bg-slate-950/60 p-1 gap-1">
            <button
              onClick={() => setActiveTab('problem')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeTab === 'problem' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Problem
            </button>
            <button
              onClick={() => setActiveTab('hints')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeTab === 'hints' ? 'bg-slate-800 text-amber-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              Hints (-HP)
              {encounter.unlockedHints.length > 0 && (
                <span className="text-[10px] font-mono bg-amber-400/20 text-amber-300 px-1.5 rounded">
                  {encounter.unlockedHints.length}/3
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('combat')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeTab === 'combat' ? 'bg-slate-800 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Big-O & Log
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === 'problem' && (
              <>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h2 className="text-lg font-bold text-slate-100">{problem.title}</h2>
                    <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300">
                      {problem.difficulty}
                    </span>
                  </div>
                  <p className="text-xs italic text-slate-400 mb-3">&ldquo;{monster.lore}&rdquo;</p>
                  <p className="text-sm text-slate-200 leading-relaxed">{problem.description}</p>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Examples
                  </div>
                  {problem.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 font-mono text-xs space-y-1"
                    >
                      <div>
                        <span className="text-slate-500">Input: </span>
                        <span className="text-slate-200">{ex.input}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Output: </span>
                        <span className="text-emerald-300">{ex.output}</span>
                      </div>
                      {ex.explanation && (
                        <div className="text-slate-400 font-sans text-[11px]">{ex.explanation}</div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Complexity Damage Tiers
                  </div>
                  <div className="space-y-1.5">
                    {damageTiers.map((tier) => (
                      <div key={tier.complexity} className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`font-mono font-semibold shrink-0 px-1.5 py-0.5 rounded ${
                            tier.rating === 'OPTIMAL'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : tier.rating === 'SOLID'
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {tier.complexity}
                        </span>
                        <span className="text-slate-300 text-right">{tier.effect}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2.5 pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300">
                      Space {problem.optimalSpaceComplexity}
                    </span>
                    <span className="text-slate-300 text-right">
                      +5 HP on Optimal or -25% counterattack
                    </span>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'hints' && (
              <div className="space-y-3">
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 text-xs text-amber-200 flex items-start gap-2.5">
                  <Heart className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    Unlocking a hint deducts HP immediately. Land an optimal{' '}
                    <span className="font-mono font-semibold">{problem.optimalComplexity}</span>{' '}
                    hit to recover +10 HP.
                  </span>
                </div>

                {problem.hints.map((hint) => {
                  const unlocked = encounter.unlockedHints.includes(hint.level);
                  const canAfford = run.playerHp > hint.hpCost && encounter.status === 'idle';
                  return (
                    <div
                      key={hint.level}
                      className={`rounded-xl border p-3.5 ${
                        unlocked
                          ? 'bg-slate-950/90 border-amber-500/35'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                            Tier {hint.level}
                          </span>
                          <span className="text-sm font-semibold text-slate-100">{hint.title}</span>
                        </div>
                        {!unlocked && (
                          <button
                            onClick={() => dispatch({ type: 'UNLOCK_HINT', level: hint.level })}
                            disabled={!canAfford}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-mono font-semibold disabled:opacity-40 cursor-pointer"
                          >
                            Unlock (-{hint.hpCost} HP)
                          </button>
                        )}
                      </div>
                      {unlocked ? (
                        <p className="text-xs text-slate-200 leading-relaxed font-mono bg-slate-900 rounded-lg p-2.5 border border-slate-800">
                          {hint.text}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500">
                          {canAfford
                            ? `Spend ${hint.hpCost} HP to reveal.`
                            : `Requires more than ${hint.hpCost} HP.`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'combat' && (
              <div className="space-y-4">
                {encounter.lastResolution && (
                  <div
                    className={`rounded-xl border p-3.5 ${
                      encounter.lastResolution.rating === 'OPTIMAL'
                        ? 'bg-emerald-500/10 border-emerald-500/35'
                        : encounter.lastResolution.rating === 'MISS'
                          ? 'bg-rose-500/10 border-rose-500/35'
                          : 'bg-amber-500/10 border-amber-500/35'
                    }`}
                  >
                    <div className="font-bold text-sm text-slate-100">
                      {encounter.lastResolution.summary}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {encounter.lastResolution.detail}
                    </p>
                  </div>
                )}

                <OpsCurveChart
                  samples={encounter.lastOutcome?.opSamples ?? []}
                  spaceSamples={encounter.lastOutcome?.spaceSamples ?? []}
                  detected={encounter.lastOutcome?.detectedComplexity}
                  optimal={problem.optimalComplexity}
                  detectedSpace={encounter.lastOutcome?.detectedSpaceComplexity}
                  optimalSpace={problem.optimalSpaceComplexity}
                  confidence={encounter.lastOutcome?.fitConfidence}
                />

                {encounter.lastOutcome?.compileError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs font-mono text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span className="break-words">{encounter.lastOutcome.compileError}</span>
                  </div>
                )}

                {encounter.lastOutcome && encounter.lastOutcome.testResults.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Test Cases
                    </div>
                    {encounter.lastOutcome.testResults.map((tr) => (
                      <div
                        key={tr.name}
                        className={`rounded-lg border px-3 py-2 text-xs ${
                          tr.passed
                            ? 'bg-emerald-500/5 border-emerald-500/25'
                            : 'bg-rose-500/10 border-rose-500/30'
                        }`}
                      >
                        <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                          {tr.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          )}
                          {tr.name}
                        </div>
                        {!tr.passed && (
                          <div className="font-mono text-[11px] text-slate-300 mt-1">
                            {tr.error ? (
                              <div className="text-rose-300">Error: {tr.error}</div>
                            ) : (
                              <>
                                <div>Expected: {JSON.stringify(tr.expected)}</div>
                                <div className="text-rose-300">Got: {JSON.stringify(tr.actual)}</div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Battle Log
                  </div>
                  {encounter.log.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-lg bg-slate-950/70 border border-slate-800 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-slate-500">T{entry.turn}</span>
                        <span
                          className={`font-medium ${
                            entry.kind === 'player-hit' || entry.kind === 'victory'
                              ? 'text-emerald-300'
                              : entry.kind === 'hint'
                                ? 'text-amber-300'
                                : entry.kind === 'monster-hit' || entry.kind === 'timeout'
                                  ? 'text-rose-300'
                                  : 'text-slate-300'
                          }`}
                        >
                          {entry.message}
                        </span>
                      </div>
                      {entry.detail && (
                        <div className="text-[11px] text-slate-400 mt-0.5 pl-6">{entry.detail}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col rounded-2xl border border-slate-800 bg-slate-900/75 overflow-hidden max-h-[660px]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-800 bg-slate-950/70">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-sky-400 text-slate-950">
                Python 3 (Pyodide)
              </span>
              <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
                Tab / Shift+Tab: 4 spaces
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCode(problem.starterPython)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
              <button
                onClick={() => setActiveTab('hints')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 transition cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                Hint (-HP)
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto bg-[#282c34]">
            <CodeMirror
              value={code}
              height="470px"
              theme={oneDark}
              extensions={extensions}
              onChange={setCode}
              indentWithTab={false}
              basicSetup={{
                lineNumbers: true,
                highlightActiveLineGutter: true,
                bracketMatching: true,
                closeBrackets: true,
                autocompletion: true,
                indentOnInput: true,
                tabSize: 4,
              }}
              className="text-sm font-mono"
            />
          </div>

          <div className="border-t border-slate-800 bg-slate-950/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400 font-mono">
              {isRunning ? (
                <span className="inline-flex items-center gap-2 text-amber-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {runStatus}
                </span>
              ) : (
                <span>
                  Time <span className="text-emerald-300 font-semibold">{problem.optimalComplexity}</span> • Space{' '}
                  <span className="text-sky-300 font-semibold">{problem.optimalSpaceComplexity}</span> •{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">Ctrl+Enter</kbd>
                </span>
              )}
            </div>

            {isMonsterDown ? (
              <button
                onClick={() => dispatch({ type: 'NEXT_ENCOUNTER' })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 font-bold text-sm hover:brightness-110 transition cursor-pointer"
              >
                {isFinalRound ? 'Claim Victory' : 'Next Encounter'}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => void handleAttack()}
                disabled={isRunning}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-bold text-sm hover:brightness-110 active:scale-[0.98] disabled:opacity-50 transition cursor-pointer"
              >
                {isRunning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Swords className="w-4 h-4" />
                )}
                {isRunning ? 'Benchmarking...' : 'Run & Attack'}
              </button>
            )}
          </div>
        </div>
      </main>
      </div>

      {exitModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          onClick={closeExitModal}
        >
          <div
            ref={exitDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="exit-battle-dialog-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleExitDialogKeyDown}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="exit-battle-dialog-title"
                  className="text-xl font-bold text-slate-100"
                >
                  Exit Battle?
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  The turn timer is paused while this dialog is open. Leaving now returns to the
                  Arena Menu without recording this run.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close exit dialog"
                onClick={closeExitModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Current Boss
                </div>
                <div className="text-sm font-bold text-slate-100 mt-0.5">{monster.name}</div>
                <div className="text-xs font-mono text-rose-300 mt-0.5">
                  {encounter.monsterHp} / {monster.maxHp} HP remaining
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Algorithm Knight
                </div>
                <div className="text-sm font-bold text-slate-100 mt-0.5">
                  Round {run.roundIndex + 1} / {run.queue.length}
                </div>
                <div className="text-xs font-mono text-emerald-300 mt-0.5">
                  {run.playerHp} / {run.playerMaxHp} HP remaining
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowExitSolution((prev) => !prev)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/35 text-emerald-200 text-xs font-semibold transition cursor-pointer"
              >
                {showExitSolution ? (
                  <>
                    <EyeOff className="w-4 h-4" />
                    Hide Optimal Solution
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    Preview Optimal Solution
                  </>
                )}
              </button>

              {showExitSolution && (
                <SolutionRevealPanel
                  monsterName={monster.name}
                  problem={problem}
                  solution={monster.referenceSolution}
                />
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                ref={continueBtnRef}
                type="button"
                onClick={closeExitModal}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-sm font-semibold transition cursor-pointer"
              >
                Continue Battle
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'RETURN_TO_TITLE' })}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 text-sm font-bold transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Exit to Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { resolveCombat } from './complexity.ts';
import { PROBLEMS } from './problems.ts';
import type {
  AttemptRecord,
  BattleLogEntry,
  EncounterState,
  GameEvent,
  GameState,
  Monster,
  RunState,
} from './types.ts';

export const PLAYER_MAX_HP = 100;

export function createInitialState(): GameState {
  return { phase: 'title' };
}

function createEncounter(monster: Monster): EncounterState {
  const problem = PROBLEMS[monster.problemId];
  return {
    monster,
    problem,
    monsterHp: monster.maxHp,
    turn: 1,
    secondsLeft: monster.turnSeconds,
    paused: false,
    status: 'idle',
    unlockedHints: [],
    lastTimeoutTurn: null,
    lastOutcome: null,
    lastResolution: null,
    log: [
      {
        id: `intro-${monster.id}`,
        turn: 1,
        kind: 'system',
        message: `${monster.name} appeared.`,
        detail: `${monster.weaknessLabel}. Turn timer ${monster.turnSeconds}s.`,
      },
    ],
  };
}

function appendLog(
  log: BattleLogEntry[],
  turn: number,
  kind: BattleLogEntry['kind'],
  message: string,
  detail?: string
): BattleLogEntry[] {
  return [{ id: `${kind}-${turn}-${log.length}`, turn, kind, message, detail }, ...log];
}

export function reduceGame(state: GameState, event: GameEvent): GameState {
  if (event.type === 'RETURN_TO_TITLE') {
    return { phase: 'title' };
  }

  if (event.type === 'START_RUN') {
    if (event.queue.length === 0) return state;
    const run: RunState = {
      mode: event.mode,
      modeLabel: event.modeLabel,
      queue: event.queue,
      roundIndex: 0,
      playerHp: PLAYER_MAX_HP,
      playerMaxHp: PLAYER_MAX_HP,
      damageOnFailedRun: event.damageOnFailedRun ?? true,
      monstersDefeated: 0,
      optimalHits: 0,
      hintsUsed: 0,
      timeoutsTaken: 0,
      hpLostToHints: 0,
      hpLostToTimers: 0,
      defeatedNames: [],
      attempts: [],
    };
    return {
      phase: 'fighting',
      run,
      encounter: createEncounter(event.queue[0]),
    };
  }

  if (state.phase !== 'fighting') {
    return state;
  }

  const { run, encounter } = state;

  switch (event.type) {
    case 'TOGGLE_PAUSE': {
      if (encounter.status !== 'idle') return state;
      return {
        phase: 'fighting',
        run,
        encounter: { ...encounter, paused: !encounter.paused },
      };
    }

    case 'SET_PAUSED': {
      if (encounter.status !== 'idle' && encounter.status !== 'running') return state;
      if (encounter.paused === event.paused) return state;
      return {
        phase: 'fighting',
        run,
        encounter: { ...encounter, paused: event.paused },
      };
    }

    case 'TOGGLE_FAIL_DAMAGE': {
      return {
        phase: 'fighting',
        run: { ...run, damageOnFailedRun: !run.damageOnFailedRun },
        encounter,
      };
    }

    case 'TICK_SECOND': {
      if (encounter.paused || encounter.status !== 'idle') {
        return state;
      }
      if (encounter.secondsLeft > 1) {
        return {
          phase: 'fighting',
          run,
          encounter: { ...encounter, secondsLeft: encounter.secondsLeft - 1 },
        };
      }

      const dmg = encounter.monster.attackPower;
      const nextHp = Math.max(0, run.playerHp - dmg);
      const nextRun: RunState = {
        ...run,
        playerHp: nextHp,
        timeoutsTaken: run.timeoutsTaken + 1,
        hpLostToTimers: run.hpLostToTimers + dmg,
      };

      if (nextHp <= 0) {
        return { phase: 'finished', outcome: 'defeat', run: nextRun };
      }

      return {
        phase: 'fighting',
        run: nextRun,
        encounter: {
          ...encounter,
          turn: encounter.turn + 1,
          secondsLeft: encounter.monster.turnSeconds,
          lastTimeoutTurn: encounter.turn,
          log: appendLog(
            encounter.log,
            encounter.turn,
            'timeout',
            `Round timer expired. ${encounter.monster.name} strikes for -${dmg} HP.`,
            'Turn clock reset.'
          ),
        },
      };
    }

    case 'UNLOCK_HINT': {
      if (encounter.status !== 'idle') return state;
      if (encounter.unlockedHints.includes(event.level)) return state;
      const hint = encounter.problem.hints.find((h) => h.level === event.level);
      if (!hint || run.playerHp <= hint.hpCost) return state;

      const nextRun: RunState = {
        ...run,
        playerHp: run.playerHp - hint.hpCost,
        hintsUsed: run.hintsUsed + 1,
        hpLostToHints: run.hpLostToHints + hint.hpCost,
      };
      return {
        phase: 'fighting',
        run: nextRun,
        encounter: {
          ...encounter,
          unlockedHints: [...encounter.unlockedHints, event.level],
          log: appendLog(
            encounter.log,
            encounter.turn,
            'hint',
            `Unlocked Hint ${hint.level} (-${hint.hpCost} HP).`,
            hint.title
          ),
        },
      };
    }

    case 'ATTACK_STARTED': {
      if (encounter.status !== 'idle') return state;
      return {
        phase: 'fighting',
        run,
        encounter: { ...encounter, status: 'running', lastTimeoutTurn: null },
      };
    }

    case 'ATTACK_RESOLVED': {
      if (encounter.status !== 'running') return state;
      const rawResolution = resolveCombat(event.outcome, encounter.problem, encounter.monster, {
        damageOnFailedRun: run.damageOnFailedRun,
      });

      const nextMonsterHp = Math.max(0, encounter.monsterHp - rawResolution.playerDamageDealt);
      const monsterDown = nextMonsterHp <= 0;
      const actualCounter = monsterDown ? 0 : rawResolution.monsterDamageDealt;
      const resolution =
        monsterDown && rawResolution.monsterDamageDealt > 0
          ? {
              ...rawResolution,
              monsterDamageDealt: 0,
              detail: rawResolution.detail.replace(
                /Dealt (\d+) damage and took \d+ HP counterattack\./,
                'Dealt $1 lethal damage.'
              ),
            }
          : rawResolution;

      const attempt: AttemptRecord = {
        monsterId: encounter.monster.id,
        dataStructure: encounter.monster.dataStructure,
        problemId: encounter.problem.id,
        rating: resolution.rating,
        detectedComplexity: resolution.detectedComplexity ?? null,
        optimalComplexity: resolution.optimalComplexity,
        detectedSpaceComplexity: resolution.detectedSpaceComplexity ?? null,
        optimalSpaceComplexity: resolution.optimalSpaceComplexity,
        damageDealt: resolution.playerDamageDealt,
        damageTaken: actualCounter,
      };

      const nextPlayerHp = Math.max(
        0,
        Math.min(run.playerMaxHp, run.playerHp + resolution.playerHeal - actualCounter)
      );

      const nextRun: RunState = {
        ...run,
        playerHp: nextPlayerHp,
        optimalHits: run.optimalHits + (resolution.rating === 'OPTIMAL' ? 1 : 0),
        attempts: [...run.attempts, attempt],
      };

      if (nextPlayerHp <= 0) {
        return { phase: 'finished', outcome: 'defeat', run: nextRun };
      }

      const logKind: BattleLogEntry['kind'] =
        resolution.playerDamageDealt > 0
          ? 'player-hit'
          : actualCounter > 0
            ? 'monster-hit'
            : 'system';

      let nextLog = appendLog(
        encounter.log,
        encounter.turn,
        logKind,
        resolution.summary,
        resolution.detail
      );

      if (monsterDown) {
        nextLog = appendLog(nextLog, encounter.turn, 'victory', `${encounter.monster.name} defeated.`);
      }

      return {
        phase: 'fighting',
        run: nextRun,
        encounter: {
          ...encounter,
          monsterHp: nextMonsterHp,
          status: monsterDown ? 'monster_down' : 'idle',
          turn: monsterDown ? encounter.turn : encounter.turn + 1,
          secondsLeft:
            !monsterDown && resolution.playerDamageDealt > 0
              ? encounter.monster.turnSeconds
              : encounter.secondsLeft,
          lastOutcome: event.outcome,
          lastResolution: resolution,
          log: nextLog,
        },
      };
    }

    case 'NEXT_ENCOUNTER': {
      if (encounter.status !== 'monster_down') return state;
      const nextDefeatedCount = run.monstersDefeated + 1;
      const nextDefeatedNames = [...run.defeatedNames, encounter.monster.name];
      const nextIndex = run.roundIndex + 1;

      const updatedRun: RunState = {
        ...run,
        monstersDefeated: nextDefeatedCount,
        defeatedNames: nextDefeatedNames,
        roundIndex: nextIndex,
        playerHp: Math.min(run.playerMaxHp, run.playerHp + 10),
      };

      if (nextIndex >= run.queue.length) {
        return {
          phase: 'finished',
          outcome: 'victory',
          run: { ...updatedRun, roundIndex: run.roundIndex, playerHp: run.playerHp },
        };
      }

      return {
        phase: 'fighting',
        run: updatedRun,
        encounter: createEncounter(run.queue[nextIndex]),
      };
    }
  }
}

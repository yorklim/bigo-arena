import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MONSTERS } from './monsters.ts';
import { createInitialState, PLAYER_MAX_HP, reduceGame } from './reducer.ts';
import type { ExecutionOutcome, GameState } from './types.ts';

const mimic = MONSTERS.find((m) => m.id === 'hash-mimic')!;
const wraith = MONSTERS.find((m) => m.id === 'stride-wraith')!;

function startFight(queue = [wraith, mimic]): GameState {
  return reduceGame(createInitialState(), {
    type: 'START_RUN',
    mode: 'random-gauntlet',
    modeLabel: 'Random Gauntlet',
    queue,
  });
}

describe('reduceGame state machine', () => {
  it('starts in fighting phase with first monster stats', () => {
    const state = startFight();
    assert.equal(state.phase, 'fighting');
    if (state.phase !== 'fighting') return;
    assert.equal(state.run.playerHp, PLAYER_MAX_HP);
    assert.equal(state.encounter.monster.id, wraith.id);
    assert.equal(state.encounter.monsterHp, wraith.maxHp);
    assert.equal(state.encounter.secondsLeft, wraith.turnSeconds);
  });

  it('deducts HP when unlocking a hint and refuses duplicate unlocks', () => {
    let state = startFight([mimic]);
    state = reduceGame(state, { type: 'UNLOCK_HINT', level: 1 });
    assert.equal(state.phase, 'fighting');
    if (state.phase !== 'fighting') return;

    assert.equal(state.run.playerHp, PLAYER_MAX_HP - 10);
    assert.equal(state.run.hpLostToHints, 10);
    assert.deepEqual(state.encounter.unlockedHints, [1]);

    const afterDup = reduceGame(state, { type: 'UNLOCK_HINT', level: 1 });
    if (afterDup.phase !== 'fighting') return;
    assert.equal(afterDup.run.playerHp, PLAYER_MAX_HP - 10);
  });

  it('strikes the player and resets the turn clock when secondsLeft hits 0', () => {
    let state = startFight([mimic]);
    for (let i = 0; i < mimic.turnSeconds; i++) {
      state = reduceGame(state, { type: 'TICK_SECOND' });
    }
    assert.equal(state.phase, 'fighting');
    if (state.phase !== 'fighting') return;
    assert.equal(state.run.playerHp, PLAYER_MAX_HP - mimic.attackPower);
    assert.equal(state.run.timeoutsTaken, 1);
    assert.equal(state.run.hpLostToTimers, mimic.attackPower);
    assert.equal(state.encounter.secondsLeft, mimic.turnSeconds);
    assert.equal(state.encounter.turn, 2);
    assert.equal(state.encounter.lastTimeoutTurn, 1);

    state = reduceGame(state, { type: 'ATTACK_STARTED' });
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.lastTimeoutTurn, null);
  });

  it('supports explicit SET_PAUSED for modals and clean exit via RETURN_TO_TITLE', () => {
    let state = startFight([mimic]);
    state = reduceGame(state, { type: 'SET_PAUSED', paused: true });
    assert.equal(state.phase, 'fighting');
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.paused, true);

    state = reduceGame(state, { type: 'TICK_SECOND' });
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.secondsLeft, mimic.turnSeconds);

    state = reduceGame(state, { type: 'SET_PAUSED', paused: false });
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.paused, false);

    state = reduceGame(state, { type: 'TICK_SECOND' });
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.secondsLeft, mimic.turnSeconds - 1);

    state = reduceGame(state, { type: 'ATTACK_STARTED' });
    state = reduceGame(state, { type: 'SET_PAUSED', paused: true });
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.paused, false);

    state = reduceGame(state, { type: 'RETURN_TO_TITLE' });
    assert.equal(state.phase, 'title');
  });

  it('does not decrement the timer while paused or running code', () => {
    let state = startFight([mimic]);
    state = reduceGame(state, { type: 'TOGGLE_PAUSE' });
    state = reduceGame(state, { type: 'TICK_SECOND' });
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.secondsLeft, mimic.turnSeconds);

    state = reduceGame(state, { type: 'TOGGLE_PAUSE' });
    state = reduceGame(state, { type: 'ATTACK_STARTED' });
    state = reduceGame(state, { type: 'TICK_SECOND' });
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.secondsLeft, mimic.turnSeconds);
  });

  it('transitions to defeat when timer strikes drop player HP to 0', () => {
    let state = startFight([mimic]);
    for (let t = 0; t < mimic.turnSeconds * 6; t++) {
      if (state.phase !== 'fighting') break;
      state = reduceGame(state, { type: 'TICK_SECOND' });
    }
    assert.equal(state.phase, 'finished');
    if (state.phase !== 'finished') return;
    assert.equal(state.outcome, 'defeat');
    assert.equal(state.run.playerHp, 0);
  });

  it('transitions through monster_down -> next encounter -> victory on optimal clears', () => {
    let state = startFight([wraith, mimic]);
    const optimalWraith: ExecutionOutcome = {
      allPassed: true,
      testResults: [],
      opSamples: [],
      detectedComplexity: 'O(log n)',
      stdout: [],
    };
    state = reduceGame(state, { type: 'ATTACK_STARTED' });
    state = reduceGame(state, { type: 'ATTACK_RESOLVED', outcome: optimalWraith });

    assert.equal(state.phase, 'fighting');
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.status, 'monster_down');
    assert.equal(state.encounter.monsterHp, 0);

    state = reduceGame(state, { type: 'NEXT_ENCOUNTER' });
    assert.equal(state.phase, 'fighting');
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.monster.id, mimic.id);
    assert.equal(state.run.monstersDefeated, 1);

    const optimalMimic: ExecutionOutcome = {
      allPassed: true,
      testResults: [],
      opSamples: [],
      detectedComplexity: 'O(n)',
      stdout: [],
    };
    state = reduceGame(state, { type: 'ATTACK_STARTED' });
    state = reduceGame(state, { type: 'ATTACK_RESOLVED', outcome: optimalMimic });
    state = reduceGame(state, { type: 'NEXT_ENCOUNTER' });

    assert.equal(state.phase, 'finished');
    if (state.phase !== 'finished') return;
    assert.equal(state.outcome, 'victory');
    assert.equal(state.run.monstersDefeated, 2);
    assert.equal(state.run.optimalHits, 2);
  });

  it('respects damageOnFailedRun toggle while still trading damage on non-optimal passing hits', () => {
    let state = reduceGame(createInitialState(), {
      type: 'START_RUN',
      mode: 'duel',
      modeLabel: 'Duel',
      queue: [mimic],
      damageOnFailedRun: false,
    });

    // Failed run deals 0 damage to player when toggle is off
    state = reduceGame(state, { type: 'ATTACK_STARTED' });
    state = reduceGame(state, {
      type: 'ATTACK_RESOLVED',
      outcome: {
        allPassed: false,
        testResults: [{ name: 't1', passed: false, expected: [0, 1], actual: [] }],
        opSamples: [],
        stdout: [],
      },
    });
    assert.equal(state.phase, 'fighting');
    if (state.phase !== 'fighting') return;
    assert.equal(state.run.playerHp, PLAYER_MAX_HP);

    // Non-optimal passing hit still deals partial damage AND takes counterattack
    state = reduceGame(state, { type: 'ATTACK_STARTED' });
    state = reduceGame(state, {
      type: 'ATTACK_RESOLVED',
      outcome: {
        allPassed: true,
        testResults: [],
        opSamples: [],
        detectedComplexity: 'O(n^2)',
        stdout: [],
      },
    });
    if (state.phase !== 'fighting') return;
    assert.equal(state.encounter.monsterHp, mimic.maxHp - Math.round(mimic.maxHp * 0.4));
    assert.equal(state.run.playerHp, PLAYER_MAX_HP - mimic.attackPower);

    // Flipping toggle ON mid-battle causes subsequent failed run to deal HP damage
    state = reduceGame(state, { type: 'TOGGLE_FAIL_DAMAGE' });
    if (state.phase !== 'fighting') return;
    assert.equal(state.run.damageOnFailedRun, true);
    const hpBeforeFail = state.run.playerHp;
    state = reduceGame(state, { type: 'ATTACK_STARTED' });
    state = reduceGame(state, {
      type: 'ATTACK_RESOLVED',
      outcome: {
        allPassed: false,
        testResults: [{ name: 't1', passed: false, expected: [0, 1], actual: [] }],
        opSamples: [],
        stdout: [],
      },
    });
    if (state.phase !== 'fighting') return;
    assert.ok(state.run.playerHp < hpBeforeFail);
  });
});

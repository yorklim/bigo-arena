import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MONSTERS } from './monsters.ts';
import type { CombatResolution, DataStructureType } from './types.ts';
import { buildCombatVfxEvent, getCounterVfxStyle } from './vfx.ts';

function makeResolution(overrides: Partial<CombatResolution>): CombatResolution {
  return {
    rating: 'OPTIMAL',
    playerDamageDealt: 100,
    monsterDamageDealt: 0,
    playerHeal: 10,
    detectedComplexity: 'O(n)',
    optimalComplexity: 'O(n)',
    detectedSpaceComplexity: 'O(n)',
    optimalSpaceComplexity: 'O(n)',
    spaceMastery: false,
    summary: 'OPTIMAL HIT',
    detail: 'Dealt 100 damage.',
    ...overrides,
  };
}

describe('buildCombatVfxEvent', () => {
  const hashMimic = MONSTERS.find((m) => m.id === 'hash-mimic')!;
  const memoDragon = MONSTERS.find((m) => m.id === 'memo-dragon')!;
  const strideWraith = MONSTERS.find((m) => m.id === 'stride-wraith')!;

  it('maps every data structure to its themed monster counterattack style', () => {
    const expected: Record<DataStructureType, string> = {
      array: 'binary_pulse',
      hashmap: 'hash_burst',
      stack: 'stack_crush',
      tree: 'tree_lash',
      dp: 'dp_flame',
    };

    for (const [ds, style] of Object.entries(expected)) {
      assert.equal(getCounterVfxStyle(ds as DataStructureType), style);
    }
  });

  it('maps OPTIMAL hits to optimal_beam, heavy shake, no counter, and heal popup', () => {
    const event = buildCombatVfxEvent({
      id: 1,
      kind: 'combat',
      monster: memoDragon,
      monsterDefeated: true,
      resolution: makeResolution({
        rating: 'OPTIMAL',
        playerDamageDealt: 125,
        monsterDamageDealt: 0,
        playerHeal: 15,
        spaceMastery: true,
      }),
    });

    assert.equal(event.attackStyle, 'optimal_beam');
    assert.equal(event.counterStyle, 'none');
    assert.equal(event.shake, 'heavy');
    assert.equal(event.sfxKind, 'optimal');
    assert.equal(event.isVictory, true);
    assert.deepEqual(event.popups, {
      bossDamage: 125,
      playerDamage: null,
      playerHeal: 15,
      label: 'OPTIMAL SHATTER',
    });
  });

  it('maps SOLID hits to solid_slash with themed monster counterattack', () => {
    const event = buildCombatVfxEvent({
      id: 2,
      kind: 'combat',
      monster: hashMimic,
      resolution: makeResolution({
        rating: 'SOLID',
        playerDamageDealt: 65,
        monsterDamageDealt: 11,
        playerHeal: 0,
      }),
    });

    assert.equal(event.attackStyle, 'solid_slash');
    assert.equal(event.counterStyle, 'hash_burst');
    assert.equal(event.shake, 'light');
    assert.equal(event.sfxKind, 'solid');
    assert.deepEqual(event.popups, {
      bossDamage: 65,
      playerDamage: 11,
      playerHeal: null,
      label: 'SOLID SLASH',
    });
  });

  it('maps GLANCING and WEAK hits to brute_sparks and escalates shake on heavy counters', () => {
    const glancing = buildCombatVfxEvent({
      id: 3,
      kind: 'combat',
      monster: hashMimic,
      resolution: makeResolution({
        rating: 'GLANCING',
        playerDamageDealt: 40,
        monsterDamageDealt: 14,
        playerHeal: 0,
      }),
    });

    assert.equal(glancing.attackStyle, 'brute_sparks');
    assert.equal(glancing.counterStyle, 'hash_burst');
    assert.equal(glancing.shake, 'light');
    assert.equal(glancing.sfxKind, 'glancing');
    assert.deepEqual(glancing.popups, {
      bossDamage: 40,
      playerDamage: 14,
      playerHeal: null,
      label: 'GLANCING',
    });

    const weakHeavyCounter = buildCombatVfxEvent({
      id: 4,
      kind: 'combat',
      monster: memoDragon,
      resolution: makeResolution({
        rating: 'WEAK',
        playerDamageDealt: 31,
        monsterDamageDealt: 30,
        playerHeal: 0,
      }),
    });

    assert.equal(weakHeavyCounter.attackStyle, 'brute_sparks');
    assert.equal(weakHeavyCounter.counterStyle, 'dp_flame');
    assert.equal(weakHeavyCounter.shake, 'heavy');
    assert.equal(weakHeavyCounter.popups.label, 'WEAK');
    assert.equal(weakHeavyCounter.popups.playerDamage, 30);
  });

  it('suppresses counterattack VFX and player damage popup when boss is defeated on a non-optimal hit', () => {
    const event = buildCombatVfxEvent({
      id: 5,
      kind: 'combat',
      monster: hashMimic,
      monsterDefeated: true,
      resolution: makeResolution({
        rating: 'GLANCING',
        playerDamageDealt: 40,
        monsterDamageDealt: 18,
        playerHeal: 0,
      }),
    });

    assert.equal(event.counterStyle, 'none');
    assert.equal(event.popups.playerDamage, null);
    assert.equal(event.isVictory, true);
  });

  it('maps MISS with zero fail damage to fizzle, no shake, and fizzle SFX', () => {
    const event = buildCombatVfxEvent({
      id: 6,
      kind: 'combat',
      monster: hashMimic,
      resolution: makeResolution({
        rating: 'MISS',
        playerDamageDealt: 0,
        monsterDamageDealt: 0,
        playerHeal: 0,
      }),
    });

    assert.equal(event.attackStyle, 'fizzle');
    assert.equal(event.counterStyle, 'none');
    assert.equal(event.shake, 'none');
    assert.equal(event.sfxKind, 'fizzle');
    assert.deepEqual(event.popups, {
      bossDamage: null,
      playerDamage: null,
      playerHeal: null,
      label: 'MISS',
    });
  });

  it('maps MISS with active fail damage to fizzle plus monster counter and counter SFX', () => {
    const event = buildCombatVfxEvent({
      id: 7,
      kind: 'combat',
      monster: memoDragon,
      resolution: makeResolution({
        rating: 'MISS',
        playerDamageDealt: 0,
        monsterDamageDealt: 20,
        playerHeal: 0,
      }),
    });

    assert.equal(event.attackStyle, 'fizzle');
    assert.equal(event.counterStyle, 'dp_flame');
    assert.equal(event.shake, 'heavy');
    assert.equal(event.sfxKind, 'counter');
    assert.equal(event.popups.playerDamage, 20);
    assert.equal(event.popups.label, 'MISS');
  });

  it('maps timeout strikes to fizzle, themed counter, and TIMEOUT popup', () => {
    const lightTimeout = buildCombatVfxEvent({
      id: 8,
      kind: 'timeout',
      monster: strideWraith,
      playerDamage: strideWraith.attackPower,
    });

    assert.equal(lightTimeout.attackStyle, 'fizzle');
    assert.equal(lightTimeout.counterStyle, 'binary_pulse');
    assert.equal(lightTimeout.shake, 'light');
    assert.equal(lightTimeout.sfxKind, 'counter');
    assert.deepEqual(lightTimeout.popups, {
      bossDamage: null,
      playerDamage: 16,
      playerHeal: null,
      label: 'TIMEOUT',
    });

    const heavyTimeout = buildCombatVfxEvent({
      id: 9,
      kind: 'timeout',
      monster: memoDragon,
      playerDamage: memoDragon.attackPower,
    });

    assert.equal(heavyTimeout.counterStyle, 'dp_flame');
    assert.equal(heavyTimeout.shake, 'heavy');
    assert.equal(heavyTimeout.popups.playerDamage, 24);
  });
});

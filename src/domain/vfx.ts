import type { CombatResolution, DataStructureType, Monster } from './types.ts';

export type AttackVfxStyle = 'optimal_beam' | 'solid_slash' | 'brute_sparks' | 'fizzle';

export type CounterVfxStyle =
  | 'none'
  | 'hash_burst'
  | 'stack_crush'
  | 'tree_lash'
  | 'dp_flame'
  | 'binary_pulse';

export type StageShake = 'heavy' | 'light' | 'none';

export type SfxKind = 'optimal' | 'solid' | 'glancing' | 'counter' | 'fizzle';

export interface CombatVfxPopups {
  bossDamage: number | null;
  playerDamage: number | null;
  playerHeal: number | null;
  label: string;
}

export interface CombatVfxEvent {
  id: number;
  attackStyle: AttackVfxStyle;
  counterStyle: CounterVfxStyle;
  shake: StageShake;
  popups: CombatVfxPopups;
  sfxKind: SfxKind;
  accentColor: string;
  isVictory: boolean;
}

export type CombatVfxMonsterInfo = Pick<Monster, 'dataStructure' | 'accentColor' | 'attackPower'>;

export type CombatVfxInput =
  | {
      id: number;
      kind: 'combat';
      resolution: CombatResolution;
      monster: CombatVfxMonsterInfo;
      monsterDefeated?: boolean;
    }
  | {
      id: number;
      kind: 'timeout';
      monster: CombatVfxMonsterInfo;
      playerDamage: number;
    };

const HEAVY_COUNTER_THRESHOLD = 20;

export function getCounterVfxStyle(
  dataStructure: DataStructureType
): Exclude<CounterVfxStyle, 'none'> {
  switch (dataStructure) {
    case 'array':
      return 'binary_pulse';
    case 'hashmap':
      return 'hash_burst';
    case 'stack':
      return 'stack_crush';
    case 'tree':
      return 'tree_lash';
    case 'dp':
      return 'dp_flame';
  }
}

export function buildCombatVfxEvent(input: CombatVfxInput): CombatVfxEvent {
  if (input.kind === 'timeout') {
    const dmg = Math.max(0, input.playerDamage);
    const hasCounter = dmg > 0;
    return {
      id: input.id,
      attackStyle: 'fizzle',
      counterStyle: hasCounter ? getCounterVfxStyle(input.monster.dataStructure) : 'none',
      shake: dmg >= HEAVY_COUNTER_THRESHOLD ? 'heavy' : hasCounter ? 'light' : 'none',
      popups: {
        bossDamage: null,
        playerDamage: hasCounter ? dmg : null,
        playerHeal: null,
        label: 'TIMEOUT',
      },
      sfxKind: hasCounter ? 'counter' : 'fizzle',
      accentColor: input.monster.accentColor,
      isVictory: false,
    };
  }

  const { resolution, monster, monsterDefeated = false } = input;
  const bossDamage = resolution.playerDamageDealt > 0 ? resolution.playerDamageDealt : null;
  const effectivePlayerDamage = monsterDefeated ? 0 : Math.max(0, resolution.monsterDamageDealt);
  const playerDamage = effectivePlayerDamage > 0 ? effectivePlayerDamage : null;
  const playerHeal = resolution.playerHeal > 0 ? resolution.playerHeal : null;
  const counterStyle: CounterVfxStyle =
    effectivePlayerDamage > 0 ? getCounterVfxStyle(monster.dataStructure) : 'none';

  switch (resolution.rating) {
    case 'OPTIMAL':
      return {
        id: input.id,
        attackStyle: 'optimal_beam',
        counterStyle: 'none',
        shake: 'heavy',
        popups: {
          bossDamage,
          playerDamage: null,
          playerHeal,
          label: 'OPTIMAL SHATTER',
        },
        sfxKind: 'optimal',
        accentColor: monster.accentColor,
        isVictory: monsterDefeated,
      };

    case 'SOLID':
      return {
        id: input.id,
        attackStyle: 'solid_slash',
        counterStyle,
        shake: effectivePlayerDamage >= HEAVY_COUNTER_THRESHOLD ? 'heavy' : 'light',
        popups: {
          bossDamage,
          playerDamage,
          playerHeal,
          label: 'SOLID SLASH',
        },
        sfxKind: 'solid',
        accentColor: monster.accentColor,
        isVictory: monsterDefeated,
      };

    case 'GLANCING':
    case 'WEAK':
      return {
        id: input.id,
        attackStyle: 'brute_sparks',
        counterStyle,
        shake: effectivePlayerDamage >= HEAVY_COUNTER_THRESHOLD ? 'heavy' : 'light',
        popups: {
          bossDamage,
          playerDamage,
          playerHeal,
          label: resolution.rating === 'GLANCING' ? 'GLANCING' : 'WEAK',
        },
        sfxKind: 'glancing',
        accentColor: monster.accentColor,
        isVictory: monsterDefeated,
      };

    case 'MISS':
      return {
        id: input.id,
        attackStyle: 'fizzle',
        counterStyle,
        shake:
          effectivePlayerDamage >= HEAVY_COUNTER_THRESHOLD
            ? 'heavy'
            : effectivePlayerDamage > 0
              ? 'light'
              : 'none',
        popups: {
          bossDamage: null,
          playerDamage,
          playerHeal: null,
          label: 'MISS',
        },
        sfxKind: effectivePlayerDamage > 0 ? 'counter' : 'fizzle',
        accentColor: monster.accentColor,
        isVictory: false,
      };
  }
}

'use client';

import type { CSSProperties } from 'react';
import type { CombatVfxEvent, CounterVfxStyle } from '@/domain/vfx';

interface BattleStageVfxProps {
  event: CombatVfxEvent;
}

const OPTIMAL_SHARDS = [
  { tx: '-54px', ty: '-36px', rot: '-35deg', color: '#34d399' },
  { tx: '58px', ty: '-34px', rot: '42deg', color: '#22d3ee' },
  { tx: '-64px', ty: '18px', rot: '-60deg', color: '#6ee7b7' },
  { tx: '62px', ty: '22px', rot: '55deg', color: '#67e8f9' },
  { tx: '-20px', ty: '-52px', rot: '-18deg', color: '#a7f3d0' },
  { tx: '28px', ty: '42px', rot: '28deg', color: '#5eead4' },
];

const BRUTE_SPARKS = [
  { tx: '-38px', ty: '-28px', size: 'w-2 h-2', color: 'bg-orange-400' },
  { tx: '40px', ty: '-22px', size: 'w-2.5 h-2.5', color: 'bg-amber-300' },
  { tx: '-28px', ty: '26px', size: 'w-1.5 h-1.5', color: 'bg-orange-300' },
  { tx: '34px', ty: '28px', size: 'w-2 h-2', color: 'bg-amber-400' },
  { tx: '6px', ty: '-36px', size: 'w-1.5 h-1.5', color: 'bg-yellow-200' },
];

const SOLID_SPARKS = [
  { tx: '-44px', ty: '-28px', size: 'w-2.5 h-2.5', color: 'bg-amber-300' },
  { tx: '48px', ty: '24px', size: 'w-2 h-2', color: 'bg-yellow-200' },
  { tx: '32px', ty: '-34px', size: 'w-2 h-2', color: 'bg-amber-400' },
];

const COUNTER_THEME: Record<
  Exclude<CounterVfxStyle, 'none'>,
  { ring: string; glow: string; tag: string; stroke: string }
> = {
  hash_burst: {
    ring: 'border-amber-400/85',
    glow: 'rgba(251, 191, 36, 0.35)',
    tag: 'HASH BURST',
    stroke: '#fbbf24',
  },
  stack_crush: {
    ring: 'border-sky-400/85',
    glow: 'rgba(56, 189, 248, 0.35)',
    tag: 'STACK CRUSH',
    stroke: '#38bdf8',
  },
  tree_lash: {
    ring: 'border-violet-400/85',
    glow: 'rgba(167, 139, 250, 0.35)',
    tag: 'TREE LASH',
    stroke: '#a78bfa',
  },
  dp_flame: {
    ring: 'border-rose-400/90',
    glow: 'rgba(251, 113, 133, 0.4)',
    tag: 'DP FLAME',
    stroke: '#fb7185',
  },
  binary_pulse: {
    ring: 'border-teal-400/85',
    glow: 'rgba(45, 212, 191, 0.35)',
    tag: 'BINARY PULSE',
    stroke: '#2dd4bf',
  },
};

function makeMotionVars(tx: string, ty: string, rot = '0deg'): CSSProperties {
  return {
    '--tx': tx,
    '--ty': ty,
    '--rot': rot,
  } as CSSProperties;
}

export function BattleStageVfx({ event }: BattleStageVfxProps) {
  const { attackStyle, counterStyle, popups } = event;
  const counterTheme = counterStyle !== 'none' ? COUNTER_THEME[counterStyle] : null;
  const showPlayerPopup =
    popups.playerDamage !== null || popups.playerHeal !== null || attackStyle === 'fizzle';

  const bossTextColor =
    attackStyle === 'optimal_beam'
      ? 'text-emerald-300 drop-shadow-[0_0_14px_rgba(52,211,153,0.85)]'
      : attackStyle === 'solid_slash'
        ? 'text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.75)]'
        : 'text-orange-300 drop-shadow-[0_0_10px_rgba(251,146,60,0.7)]';

  const bossBadgeColor =
    attackStyle === 'optimal_beam'
      ? 'bg-emerald-500/25 border-emerald-300/60 text-emerald-100'
      : attackStyle === 'solid_slash'
        ? 'bg-amber-500/25 border-amber-300/60 text-amber-100'
        : 'bg-orange-500/25 border-orange-300/55 text-orange-100';

  return (
    <div
      data-testid="vfx-overlay"
      data-vfx-style={attackStyle}
      data-counter-style={counterStyle}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      {/* Complexity-scaled hero attack VFX */}
      {attackStyle === 'optimal_beam' && (
        <>
          <svg
            viewBox="0 0 1000 180"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full animate-vfx-beam"
          >
            <defs>
              <linearGradient id={`opt-beam-${event.id}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
                <stop offset="22%" stopColor="#34d399" stopOpacity="0.95" />
                <stop offset="78%" stopColor="#67e8f9" stopOpacity="1" />
                <stop offset="100%" stopColor="#ecfeff" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <line
              x1="150"
              y1="90"
              x2="865"
              y2="90"
              stroke={`url(#opt-beam-${event.id})`}
              strokeWidth="28"
              strokeLinecap="round"
              opacity="0.35"
            />
            <line
              x1="160"
              y1="90"
              x2="865"
              y2="90"
              stroke={`url(#opt-beam-${event.id})`}
              strokeWidth="10"
              strokeLinecap="round"
            />
            <line
              x1="185"
              y1="90"
              x2="865"
              y2="90"
              stroke="#ecfeff"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </svg>

          <div className="absolute right-[13%] top-1/2 -translate-y-1/2 w-36 h-36 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-emerald-300/90 shadow-[0_0_24px_rgba(52,211,153,0.75)] animate-vfx-shockwave" />
            <div className="absolute inset-3 rounded-full border-2 border-cyan-300/80 animate-vfx-shockwave-delayed" />
            <svg viewBox="0 0 120 120" className="w-32 h-32 animate-vfx-slash-optimal">
              <path
                d="M14 104 L106 16"
                stroke="#ecfeff"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M14 104 L106 16"
                stroke="#34d399"
                strokeWidth="14"
                strokeLinecap="round"
                opacity="0.45"
              />
              <path
                d="M28 24 L94 96"
                stroke="#22d3ee"
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity="0.85"
              />
            </svg>
            {OPTIMAL_SHARDS.map((shard, index) => (
              <span
                key={index}
                className="absolute w-3 h-1.5 rounded-xs animate-vfx-shard"
                style={{
                  backgroundColor: shard.color,
                  boxShadow: `0 0 10px ${shard.color}`,
                  ...makeMotionVars(shard.tx, shard.ty, shard.rot),
                }}
              />
            ))}
          </div>
        </>
      )}

      {attackStyle === 'solid_slash' && (
        <div className="absolute right-[13%] top-1/2 -translate-y-1/2 w-32 h-32 flex items-center justify-center">
          <div className="absolute inset-2 rounded-full border-2 border-amber-300/85 shadow-[0_0_18px_rgba(251,191,36,0.6)] animate-vfx-shockwave" />
          <svg viewBox="0 0 120 120" className="w-32 h-32 animate-vfx-slash-solid">
            <path
              d="M18 96 Q58 40 104 20"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="12"
              strokeLinecap="round"
              opacity="0.45"
            />
            <path
              d="M18 96 Q58 40 104 20"
              fill="none"
              stroke="#fef3c7"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </svg>
          {SOLID_SPARKS.map((spark, index) => (
            <span
              key={index}
              className={`absolute rounded-full ${spark.size} ${spark.color} animate-vfx-spark`}
              style={makeMotionVars(spark.tx, spark.ty)}
            />
          ))}
        </div>
      )}

      {attackStyle === 'brute_sparks' && (
        <div className="absolute right-[14%] top-1/2 -translate-y-1/2 w-28 h-28 flex items-center justify-center">
          <div className="absolute w-14 h-14 rounded-full bg-orange-400/25 border border-orange-300/50 blur-[1px] animate-vfx-puff" />
          {BRUTE_SPARKS.map((spark, index) => (
            <span
              key={index}
              className={`absolute rounded-full ${spark.size} ${spark.color} shadow-[0_0_8px_rgba(251,146,60,0.8)] animate-vfx-spark`}
              style={makeMotionVars(spark.tx, spark.ty)}
            />
          ))}
        </div>
      )}

      {attackStyle === 'fizzle' && (
        <div className="absolute left-[14%] top-1/2 -translate-y-1/2 w-24 h-24 flex items-center justify-center">
          <div className="absolute w-14 h-14 rounded-full border border-rose-400/50 bg-rose-500/15 animate-vfx-fizzle" />
          <span
            className="absolute w-2 h-2 rounded-full bg-rose-300/80 animate-vfx-spark"
            style={makeMotionVars('-22px', '-18px')}
          />
          <span
            className="absolute w-1.5 h-1.5 rounded-full bg-rose-400/80 animate-vfx-spark"
            style={makeMotionVars('20px', '14px')}
          />
        </div>
      )}

      {/* Monster-themed counterattack visual on Hero side */}
      {counterTheme && (
        <div className="absolute left-[13%] top-1/2 -translate-y-1/2 w-32 h-32 flex items-center justify-center">
          <div
            className="absolute inset-0 rounded-full blur-xl animate-vfx-counter-flash"
            style={{ backgroundColor: counterTheme.glow }}
          />
          <div
            className={`absolute inset-3 rounded-full border-2 ${counterTheme.ring} animate-vfx-counter-pulse`}
          />

          {counterStyle === 'hash_burst' && (
            <svg viewBox="0 0 100 100" className="w-24 h-24 animate-vfx-counter-flash">
              <rect
                x="24"
                y="24"
                width="52"
                height="52"
                rx="8"
                fill="none"
                stroke={counterTheme.stroke}
                strokeWidth="3.5"
                strokeDasharray="10 6"
              />
              <text
                x="50"
                y="56"
                textAnchor="middle"
                fill="#fde68a"
                fontSize="16"
                fontWeight="bold"
                fontFamily="monospace"
              >
                {'{!}'}
              </text>
            </svg>
          )}

          {counterStyle === 'stack_crush' && (
            <svg viewBox="0 0 100 100" className="w-24 h-24 animate-vfx-counter-slam">
              <rect x="20" y="20" width="60" height="10" rx="3" fill={counterTheme.stroke} opacity="0.9" />
              <rect x="24" y="40" width="52" height="10" rx="3" fill="#bae6fd" opacity="0.85" />
              <rect x="28" y="60" width="44" height="10" rx="3" fill={counterTheme.stroke} opacity="0.75" />
            </svg>
          )}

          {counterStyle === 'tree_lash' && (
            <svg viewBox="0 0 100 100" className="w-24 h-24 animate-vfx-counter-flash">
              <path
                d="M50 16 L30 50 L20 82 M50 16 L70 50 L80 82 M30 50 L46 78 M70 50 L54 78"
                fill="none"
                stroke={counterTheme.stroke}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
          )}

          {counterStyle === 'dp_flame' && (
            <svg viewBox="0 0 100 100" className="w-24 h-24 animate-vfx-counter-flash">
              <path
                d="M50 14 C72 34, 80 58, 66 80 C60 88, 40 88, 34 80 C20 58, 28 34, 50 14 Z"
                fill="rgba(251, 113, 133, 0.25)"
                stroke={counterTheme.stroke}
                strokeWidth="3.5"
              />
              <path
                d="M50 32 C62 46, 64 62, 50 76 C36 62, 38 46, 50 32 Z"
                fill="#fecdd3"
                opacity="0.75"
              />
            </svg>
          )}

          {counterStyle === 'binary_pulse' && (
            <svg viewBox="0 0 100 100" className="w-24 h-24 animate-vfx-counter-flash">
              <line x1="22" y1="20" x2="22" y2="80" stroke={counterTheme.stroke} strokeWidth="4" />
              <line x1="50" y1="14" x2="50" y2="86" stroke="#ccfbf1" strokeWidth="3" strokeDasharray="6 4" />
              <line x1="78" y1="20" x2="78" y2="80" stroke={counterTheme.stroke} strokeWidth="4" />
            </svg>
          )}
        </div>
      )}

      {/* Floating Boss combat callout */}
      {popups.bossDamage !== null && (
        <div
          data-testid="vfx-boss-popup"
          className="absolute right-[8%] sm:right-[11%] top-2.5 flex flex-col items-end gap-0.5 animate-vfx-popup"
        >
          <span
            className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold tracking-wider uppercase backdrop-blur-xs ${bossBadgeColor}`}
          >
            {popups.label}
          </span>
          <span className={`font-mono text-2xl sm:text-3xl font-black tabular-nums ${bossTextColor}`}>
            -{popups.bossDamage}
          </span>
        </div>
      )}

      {/* Floating Hero combat callout */}
      {showPlayerPopup && (
        <div
          data-testid="vfx-player-popup"
          className="absolute left-[8%] sm:left-[11%] top-2.5 flex flex-col items-start gap-0.5 animate-vfx-popup"
        >
          {popups.playerHeal !== null && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-300/60 font-mono text-xs sm:text-sm font-extrabold text-emerald-200 tabular-nums drop-shadow-[0_0_10px_rgba(52,211,153,0.7)]">
              +{popups.playerHeal} HP
            </span>
          )}
          {attackStyle === 'fizzle' && (
            <span className="px-2 py-0.5 rounded-full bg-rose-500/25 border border-rose-400/60 text-[10px] font-mono font-bold tracking-wider uppercase text-rose-200">
              {popups.label}
            </span>
          )}
          {popups.playerDamage !== null && (
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-2xl sm:text-3xl font-black tabular-nums text-rose-400 drop-shadow-[0_0_12px_rgba(251,113,133,0.8)]">
                -{popups.playerDamage}
              </span>
              {counterTheme && attackStyle !== 'fizzle' && (
                <span className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-700 text-[9px] font-mono font-semibold text-slate-300">
                  {counterTheme.tag}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

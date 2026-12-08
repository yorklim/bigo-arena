'use client';

import type { Monster } from '@/domain/types';

interface MonsterSpriteProps {
  spriteKey: Monster['spriteKey'];
  accentColor: string;
  animState?: 'idle' | 'hit' | 'attack' | 'defeated';
  size?: number;
}

export function MonsterSprite({
  spriteKey,
  accentColor,
  animState = 'idle',
  size = 104,
}: MonsterSpriteProps) {
  const animClass =
    animState === 'hit'
      ? 'animate-hit-shake'
      : animState === 'attack'
        ? 'animate-lunge-left'
        : animState === 'defeated'
          ? 'opacity-25 grayscale scale-90 transition-all duration-500'
          : 'animate-float-idle';

  return (
    <div
      className={`relative flex items-center justify-center select-none ${animClass}`}
      style={{ width: size, height: size }}
    >
      <div
        className="absolute inset-2 rounded-full blur-2xl opacity-30 pointer-events-none"
        style={{ backgroundColor: accentColor }}
      />
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full relative z-10 drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]"
      >
        {spriteKey === 'stride-wraith' && (
          <g>
            <path
              d="M60 16 C36 16, 26 42, 28 84 L40 76 L50 92 L60 80 L70 92 L80 76 L92 84 C94 42, 84 16, 60 16 Z"
              fill="#0f766e"
              stroke="#5eead4"
              strokeWidth="2.5"
            />
            <line x1="60" y1="22" x2="60" y2="96" stroke="#99f6e4" strokeWidth="2" strokeDasharray="4 3" />
            <ellipse cx="47" cy="46" rx="5" ry="7" fill="#ccfbf1" />
            <ellipse cx="73" cy="46" rx="5" ry="7" fill="#ccfbf1" />
            <text x="60" y="68" textAnchor="middle" fill="#99f6e4" fontSize="11" fontWeight="bold" fontFamily="monospace">
              log n
            </text>
          </g>
        )}

        {spriteKey === 'hash-mimic' && (
          <g>
            <rect x="20" y="34" width="80" height="58" rx="10" fill="#b45309" stroke="#fcd34d" strokeWidth="3" />
            <path d="M20 56 H100" stroke="#451a03" strokeWidth="6" />
            <polygon points="32,56 38,67 44,56" fill="#fef3c7" />
            <polygon points="54,56 60,67 66,56" fill="#fef3c7" />
            <polygon points="76,56 82,67 88,56" fill="#fef3c7" />
            <circle cx="42" cy="44" r="5" fill="#fef08a" />
            <circle cx="78" cy="44" r="5" fill="#fef08a" />
            <circle cx="42" cy="44" r="2" fill="#451a03" />
            <circle cx="78" cy="44" r="2" fill="#451a03" />
            <text x="60" y="83" textAnchor="middle" fill="#fde68a" fontSize="12" fontWeight="bold" fontFamily="monospace">
              {'{k:v}'}
            </text>
          </g>
        )}

        {spriteKey === 'monotonic-gargoyle' && (
          <g>
            <path d="M12 40 L36 52 L28 74 Z" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2" />
            <path d="M108 40 L84 52 L92 74 Z" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2" />
            <rect x="34" y="26" width="52" height="68" rx="12" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="3" />
            <rect x="42" y="64" width="8" height="20" rx="2" fill="#38bdf8" />
            <rect x="55" y="54" width="8" height="30" rx="2" fill="#60a5fa" />
            <rect x="68" y="42" width="8" height="42" rx="2" fill="#fb7185" />
            <circle cx="49" cy="40" r="4" fill="#fde047" />
            <circle cx="71" cy="40" r="4" fill="#fde047" />
          </g>
        )}

        {spriteKey === 'root-sentinel' && (
          <g>
            <line x1="60" y1="32" x2="34" y2="62" stroke="#c4b5fd" strokeWidth="4" />
            <line x1="60" y1="32" x2="86" y2="62" stroke="#c4b5fd" strokeWidth="4" />
            <line x1="34" y1="62" x2="22" y2="90" stroke="#a78bfa" strokeWidth="3" />
            <line x1="34" y1="62" x2="48" y2="90" stroke="#a78bfa" strokeWidth="3" />
            <line x1="86" y1="62" x2="72" y2="90" stroke="#a78bfa" strokeWidth="3" />
            <line x1="86" y1="62" x2="98" y2="90" stroke="#a78bfa" strokeWidth="3" />
            <circle cx="60" cy="30" r="16" fill="#6d28d9" stroke="#ddd6fe" strokeWidth="3" />
            <circle cx="54" cy="29" r="3" fill="#fef08a" />
            <circle cx="66" cy="29" r="3" fill="#fef08a" />
            <circle cx="34" cy="62" r="10" fill="#5b21b6" stroke="#c4b5fd" strokeWidth="2.5" />
            <circle cx="86" cy="62" r="10" fill="#5b21b6" stroke="#c4b5fd" strokeWidth="2.5" />
            <circle cx="22" cy="90" r="7" fill="#4c1d95" stroke="#a78bfa" strokeWidth="2" />
            <circle cx="48" cy="90" r="7" fill="#4c1d95" stroke="#a78bfa" strokeWidth="2" />
            <circle cx="72" cy="90" r="7" fill="#4c1d95" stroke="#a78bfa" strokeWidth="2" />
            <circle cx="98" cy="90" r="7" fill="#4c1d95" stroke="#a78bfa" strokeWidth="2" />
          </g>
        )}

        {spriteKey === 'memo-dragon' && (
          <g>
            <path d="M16 32 L42 54 L24 72 Z" fill="#9f1239" stroke="#fda4af" strokeWidth="2" />
            <path d="M104 32 L78 54 L96 72 Z" fill="#9f1239" stroke="#fda4af" strokeWidth="2" />
            <path
              d="M36 30 L48 16 L60 28 L72 16 L84 30 L88 86 Q60 102 32 86 Z"
              fill="#be123c"
              stroke="#fda4af"
              strokeWidth="3"
            />
            <polygon points="44,44 54,48 44,52" fill="#fef08a" />
            <polygon points="76,44 66,48 76,52" fill="#fef08a" />
            <rect x="42" y="62" width="36" height="22" rx="4" fill="#4c0519" stroke="#fda4af" strokeWidth="1.5" />
            <text x="60" y="77" textAnchor="middle" fill="#fecdd3" fontSize="11" fontWeight="bold" fontFamily="monospace">
              dp[i]
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function PlayerSprite({ animState = 'idle' }: { animState?: 'idle' | 'hit' | 'attack' }) {
  const animClass =
    animState === 'hit'
      ? 'animate-hit-shake'
      : animState === 'attack'
        ? 'animate-lunge-right'
        : 'animate-float-idle';

  return (
    <div className={`relative flex items-center justify-center w-24 h-24 select-none ${animClass}`}>
      <div className="absolute inset-2 rounded-full bg-sky-400/20 blur-2xl pointer-events-none" />
      <svg viewBox="0 0 120 120" className="w-full h-full relative z-10 drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]">
        <path d="M32 98 L40 54 L80 54 L88 98 Z" fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />
        <circle cx="60" cy="40" r="22" fill="#1e293b" stroke="#38bdf8" strokeWidth="3" />
        <rect x="44" y="34" width="32" height="12" rx="6" fill="#020617" stroke="#7dd3fc" strokeWidth="1.5" />
        <circle cx="53" cy="40" r="3" fill="#22d3ee" />
        <circle cx="67" cy="40" r="3" fill="#22d3ee" />
        <line x1="88" y1="84" x2="108" y2="28" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
        <line x1="82" y1="74" x2="98" y2="80" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
        <text x="60" y="80" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="bold" fontFamily="monospace">
          py
        </text>
      </svg>
    </div>
  );
}

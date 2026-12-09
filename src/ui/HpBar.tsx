'use client';

import { useEffect, useRef, useState } from 'react';

interface HpBarProps {
  label: string;
  sublabel?: string;
  current: number;
  max: number;
  color: 'emerald' | 'rose';
  align?: 'left' | 'right';
  resetKey?: string | number;
}

export function HpBar({
  label,
  sublabel,
  current,
  max,
  color,
  align = 'left',
  resetKey,
}: HpBarProps) {
  const clamped = Math.max(0, Math.min(max, current));
  const pct = max > 0 ? (clamped / max) * 100 : 0;
  const isLow = pct <= 25 && clamped > 0;

  const [trailPct, setTrailPct] = useState(pct);
  const [healFlash, setHealFlash] = useState(false);
  const prevPctRef = useRef(pct);
  const prevResetKeyRef = useRef(resetKey);

  useEffect(() => {
    if (prevResetKeyRef.current !== resetKey) {
      prevResetKeyRef.current = resetKey;
      prevPctRef.current = pct;
      setTrailPct(pct);
      setHealFlash(false);
      return;
    }

    const prev = prevPctRef.current;
    prevPctRef.current = pct;

    if (pct < prev) {
      setHealFlash(false);
      setTrailPct((existing) => Math.max(existing, prev));
      const drainTimer = window.setTimeout(() => {
        setTrailPct(pct);
      }, 240);
      return () => window.clearTimeout(drainTimer);
    }

    if (pct > prev) {
      setTrailPct(pct);
      setHealFlash(true);
      const flashTimer = window.setTimeout(() => {
        setHealFlash(false);
      }, 650);
      return () => window.clearTimeout(flashTimer);
    }
  }, [pct, resetKey]);

  const fillClass =
    isLow && color === 'emerald'
      ? 'bg-gradient-to-r from-rose-500 to-orange-400'
      : color === 'emerald'
        ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
        : 'bg-gradient-to-r from-rose-600 to-pink-400';

  const trailClass =
    color === 'rose'
      ? 'bg-gradient-to-r from-amber-200 via-amber-300 to-white shadow-[0_0_10px_rgba(251,191,36,0.75)]'
      : 'bg-gradient-to-r from-white via-amber-200 to-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.7)]';

  return (
    <div className={`w-full ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <div
        className={`flex items-baseline justify-between gap-2 mb-1 ${
          align === 'right' ? 'flex-row-reverse' : ''
        }`}
      >
        <div className="min-w-0">
          <span className="font-bold text-slate-100 text-sm sm:text-base truncate block">
            {label}
          </span>
          {sublabel && (
            <span className="text-xs text-slate-400 block truncate">{sublabel}</span>
          )}
        </div>
        <span
          className={`font-mono text-xs sm:text-sm font-semibold shrink-0 transition-colors ${
            healFlash
              ? 'text-emerald-300'
              : isLow
                ? 'text-rose-400 animate-pulse'
                : 'text-slate-200'
          }`}
        >
          {clamped} / {max} HP
        </span>
      </div>

      <div
        className={`h-3.5 w-full rounded-full bg-slate-900/90 border overflow-hidden p-0.5 transition-all duration-300 ${
          healFlash
            ? 'border-emerald-400/90 shadow-[0_0_12px_rgba(52,211,153,0.5)]'
            : 'border-slate-700/80'
        }`}
      >
        <div className="relative h-full w-full rounded-full overflow-hidden">
          <div
            data-testid="hp-trail"
            data-draining={trailPct > pct ? 'true' : 'false'}
            className={`absolute inset-y-0 rounded-full transition-all duration-700 ease-out ${
              align === 'right' ? 'right-0' : 'left-0'
            } ${trailClass}`}
            style={{ width: `${trailPct}%` }}
          />
          <div
            className={`relative h-full rounded-full transition-all duration-300 ease-out ${fillClass} ${
              align === 'right' ? 'ml-auto' : ''
            } ${healFlash ? 'animate-hp-heal-flash' : ''}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

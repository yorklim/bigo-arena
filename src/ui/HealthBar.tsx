'use client';

interface HealthBarProps {
  label: string;
  sublabel?: string;
  current: number;
  max: number;
  color: 'emerald' | 'rose';
  align?: 'left' | 'right';
}

export function HealthBar({
  label,
  sublabel,
  current,
  max,
  color,
  align = 'left',
}: HealthBarProps) {
  const clamped = Math.max(0, Math.min(max, current));
  const pct = max > 0 ? (clamped / max) * 100 : 0;
  const isLow = pct <= 25 && clamped > 0;

  const fillClass =
    isLow && color === 'emerald'
      ? 'bg-gradient-to-r from-rose-500 to-orange-400'
      : color === 'emerald'
        ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
        : 'bg-gradient-to-r from-rose-600 to-pink-400';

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
          className={`font-mono text-xs sm:text-sm font-semibold shrink-0 ${
            isLow ? 'text-rose-400 animate-pulse' : 'text-slate-200'
          }`}
        >
          {clamped} / {max} HP
        </span>
      </div>

      <div className="h-3.5 w-full rounded-full bg-slate-900/90 border border-slate-700/80 overflow-hidden p-0.5">
        <div
          className={`h-full rounded-full transition-all duration-400 ease-out ${fillClass} ${
            align === 'right' ? 'ml-auto' : ''
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

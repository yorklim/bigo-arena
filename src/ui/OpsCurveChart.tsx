'use client';

import { COMPLEXITY_RANK, complexityBasis } from '@/domain/complexity';
import type { ComplexityClass, OpSample, SpaceSample } from '@/domain/types';

interface OpsCurveChartProps {
  samples: OpSample[];
  spaceSamples?: SpaceSample[];
  detected?: ComplexityClass;
  optimal: ComplexityClass;
  detectedSpace?: ComplexityClass;
  optimalSpace: ComplexityClass;
  confidence?: number;
}

function formatOps(n: number): string {
  if (n >= 100000) return `${Math.round(n / 1000)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(Math.round(n));
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

export function OpsCurveChart({
  samples,
  spaceSamples = [],
  detected,
  optimal,
  detectedSpace,
  optimalSpace,
  confidence,
}: OpsCurveChartProps) {
  if (samples.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-center text-xs text-slate-400">
        Pass all correctness tests to inspect your Time ops(N) curve and Space memory profile.
      </div>
    );
  }

  const width = 340;
  const height = 148;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxN = Math.max(...samples.map((p) => p.n), 1);
  const minN = Math.min(...samples.map((p) => p.n), 0);
  const maxOps = Math.max(...samples.map((p) => p.ops), 1) * 1.15;

  const toX = (n: number) =>
    maxN === minN ? padL + innerW / 2 : padL + ((n - minN) / (maxN - minN)) * innerW;
  const toY = (ops: number) => padT + innerH - Math.min(1, ops / maxOps) * innerH;

  const polyline = samples.map((p) => `${toX(p.n).toFixed(1)},${toY(p.ops).toFixed(1)}`).join(' ');

  let refPolyline = '';
  const valid = samples.filter((p) => !p.capped);
  if (detected && valid.length >= 2) {
    const anchor = valid[valid.length - 1];
    const base = complexityBasis(detected, anchor.n);
    const scale = base > 0 ? anchor.ops / base : 0;
    const refPts: string[] = [];
    for (let i = 0; i <= 18; i++) {
      const nVal = minN + ((maxN - minN) * i) / 18;
      const yVal = scale * complexityBasis(detected, Math.max(2, nVal));
      refPts.push(`${toX(nVal).toFixed(1)},${toY(yVal).toFixed(1)}`);
    }
    refPolyline = refPts.join(' ');
  }

  const isOptimal = detected != null && COMPLEXITY_RANK[detected] <= COMPLEXITY_RANK[optimal];
  const isSpaceOptimal =
    detectedSpace != null && COMPLEXITY_RANK[detectedSpace] <= COMPLEXITY_RANK[optimalSpace];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-3">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Time Curve
            </span>
            {detected && (
              <span
                className={`font-mono text-xs px-2 py-0.5 rounded-md border font-semibold ${
                  isOptimal
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                {detected}
              </span>
            )}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Target <span className="text-emerald-300">{optimal}</span>
            {confidence != null && (
              <span className="ml-2 text-slate-500">({Math.round(confidence * 100)}% fit)</span>
            )}
          </div>
        </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        {[0, 0.5, 1].map((t) => {
          const y = padT + innerH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(148,163,184,0.14)"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="9"
                fill="#94a3b8"
                fontFamily="monospace"
              >
                {formatOps(maxOps * t)}
              </text>
            </g>
          );
        })}

        {refPolyline && (
          <polyline
            fill="none"
            stroke="rgba(56, 189, 248, 0.45)"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            points={refPolyline}
          />
        )}

        <polyline
          fill="none"
          stroke={isOptimal ? '#34d399' : '#fbbf24'}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={polyline}
        />

        {samples.map((p) => (
          <g key={p.n}>
            <circle
              cx={toX(p.n)}
              cy={toY(p.ops)}
              r="4"
              fill={p.capped ? '#fb7185' : isOptimal ? '#34d399' : '#fbbf24'}
              stroke="#0f172a"
              strokeWidth="1.5"
            />
            <text
              x={toX(p.n)}
              y={height - 8}
              textAnchor="middle"
              fontSize="9"
              fill="#94a3b8"
              fontFamily="monospace"
            >
              {p.n >= 1000 ? `${(p.n / 1000).toFixed(p.n % 1000 === 0 ? 0 : 1)}k` : p.n}
            </text>
          </g>
        ))}
      </svg>
      </div>

      {spaceSamples.length > 0 && (
        <div className="border-t border-slate-800 pt-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Space Profile
              </span>
              {detectedSpace && (
                <span
                  className={`font-mono text-xs px-2 py-0.5 rounded-md border font-semibold ${
                    isSpaceOptimal
                      ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {detectedSpace}
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              Target <span className="text-sky-300">{optimalSpace}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {spaceSamples.map((sp) => (
              <div
                key={sp.n}
                className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1.5 font-mono text-[10px]"
              >
                <div className="text-slate-500">N={sp.n}</div>
                <div className="text-slate-200 font-semibold">{formatBytes(sp.bytes)}</div>
                <div className="text-slate-400">depth {sp.maxDepth}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

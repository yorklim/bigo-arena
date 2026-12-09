'use client';

import { useEffect, useState } from 'react';
import { Check, Code2, Copy } from 'lucide-react';
import type { Problem, ReferenceSolution } from '@/domain/types';

interface SolutionRevealPanelProps {
  monsterName: string;
  problem: Problem;
  solution: ReferenceSolution;
  heading?: string;
}

export function SolutionRevealPanel({
  monsterName,
  problem,
  solution,
  heading = 'Optimal Reference Solution',
}: SolutionRevealPanelProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(id);
  }, [copied]);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(solution.code);
      } else {
        const area = document.createElement('textarea');
        area.value = solution.code;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-label={`Optimal solution for ${problem.title}`}
      className="rounded-2xl border border-emerald-500/30 bg-slate-950/90 p-4 text-left space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-emerald-300">
            <Code2 className="w-3.5 h-3.5" />
            {heading}
          </div>
          <h3 className="text-base font-bold text-slate-100 mt-0.5">
            {problem.title}{' '}
            <span className="text-xs font-normal text-slate-400">({monsterName})</span>
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
            Time {problem.optimalComplexity}
          </span>
          <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/35 text-sky-300">
            Space {problem.optimalSpaceComplexity}
          </span>
        </div>
      </div>

      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{solution.summary}</p>

      <div className="rounded-xl border border-slate-800 bg-[#1e222a] overflow-hidden">
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800 bg-slate-900/90">
          <span className="text-[11px] font-mono text-slate-400">Python 3</span>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy
              </>
            )}
          </button>
        </div>
        <pre className="p-3.5 overflow-x-auto text-xs sm:text-[13px] leading-relaxed font-mono text-slate-100">
          <code>{solution.code}</code>
        </pre>
      </div>
    </section>
  );
}

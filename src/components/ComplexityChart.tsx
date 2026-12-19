import React from 'react';
import { Activity } from 'lucide-react';
import { ComplexityProfile } from '../types/game';

interface Props {
  profile: ComplexityProfile;
  targetTime: string;
}

export const ComplexityChart: React.FC<Props> = ({ profile, targetTime }) => {
  const { samples, estimatedClass, growthRatio } = profile;
  if (samples.length < 2) return null;

  const W = 280;
  const H = 96;
  const padX = 28;
  const padY = 14;
  const maxN = Math.max(...samples.map((s) => s.n), 1);
  const maxT = Math.max(...samples.map((s) => s.durationMs), 1);

  const toX = (n: number) => padX + (n / maxN) * (W - padX * 1.4);
  const toY = (t: number) => H - padY - (t / maxT) * (H - padY * 2);

  const pathD = samples
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(pt.n).toFixed(1)} ${toY(pt.durationMs).toFixed(1)}`)
    .join(' ');

  // Reference linear slope line
  const linearEndY = toY(Math.min(maxT, Math.max(0.2, samples[0].durationMs) * (maxN / Math.max(1, samples[0].n))));
  const isHeavy = estimatedClass.includes('O(N²)');

  return (
    <div className="rounded-xl border border-cyan-500/25 bg-slate-950/85 p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-cyan-300">
          <Activity className="h-3.5 w-3.5" /> Empirical Big-O Curve Profiler
        </div>
        <span
          className={`rounded-md px-2 py-0.5 font-mono-code text-[10px] font-bold ${
            isHeavy ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
          }`}
        >
          {estimatedClass} ({growthRatio}x growth) • Target {targetTime}
        </span>
      </div>

      <div className="grid items-center gap-3 sm:grid-cols-[290px_1fr]">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-24 w-full max-w-[290px]">
          <line x1={padX} y1={H - padY} x2={W - 8} y2={H - padY} stroke="#334155" strokeWidth="1" />
          <line x1={padX} y1={padY} x2={padX} y2={H - padY} stroke="#334155" strokeWidth="1" />
          {/* Ideal linear guide */}
          <line
            x1={toX(samples[0].n)}
            y1={toY(samples[0].durationMs)}
            x2={toX(maxN)}
            y2={linearEndY}
            stroke="#10b981"
            strokeDasharray="4 4"
            strokeWidth="1.2"
            opacity="0.55"
          />
          <path d={pathD} fill="none" stroke={isHeavy ? '#f43f5e' : '#22d3ee'} strokeWidth="2.5" />
          {samples.map((s) => (
            <g key={s.n}>
              <circle cx={toX(s.n)} cy={toY(s.durationMs)} r="3.5" fill={isHeavy ? '#fb7185' : '#38bdf8'} />
            </g>
          ))}
          <text x={padX} y={H - 2} fill="#64748b" fontSize="8">N={samples[0].n}</text>
          <text x={W - 46} y={H - 2} fill="#64748b" fontSize="8">N={maxN}</text>
          <text x={2} y={padY + 4} fill="#64748b" fontSize="8">{maxT.toFixed(1)}ms</text>
        </svg>

        <div className="flex flex-wrap gap-2 font-mono-code text-[11px]">
          {samples.map((pt) => (
            <div key={pt.n} className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5">
              <div className="text-[10px] text-slate-400">N = {pt.n.toLocaleString()}</div>
              <div className="font-bold text-cyan-200">{pt.durationMs}ms</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

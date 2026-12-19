import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DPTableConfig } from '../types/game';
import { sfx } from '../lib/audio';

interface Props {
  config: DPTableConfig;
  soundEnabled: boolean;
  onComplete: () => void;
}

export const DPTableEngine: React.FC<Props> = ({ config, soundEnabled, onComplete }) => {
  const values = config.values || [2, 7, 9, 3, 1, 5];
  const [dp1D, setDp1D] = useState<(number | null)[]>(() => values.map(() => null));
  const [activeIdx, setActiveIdx] = useState(0);
  const [feedback, setFeedback] = useState(config.objective);
  const [solved, setSolved] = useState(false);

  const reset = () => {
    setDp1D(values.map(() => null));
    setActiveIdx(0);
    setFeedback(config.objective);
    setSolved(false);
  };

  useEffect(() => {
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  const computeExpected1D = (i: number): number => {
    const prev1 = i >= 1 ? dp1D[i - 1] || 0 : 0;
    const prev2 = i >= 2 ? dp1D[i - 2] || 0 : 0;
    return Math.max(prev1, prev2 + values[i]);
  };

  const handleChoose1D = (choice: 'skip' | 'take') => {
    if (solved || activeIdx >= values.length) return;
    const prev1 = activeIdx >= 1 ? dp1D[activeIdx - 1] || 0 : 0;
    const prev2 = activeIdx >= 2 ? dp1D[activeIdx - 2] || 0 : 0;
    const skipVal = prev1;
    const takeVal = prev2 + values[activeIdx];
    const best = Math.max(skipVal, takeVal);
    const pickedVal = choice === 'skip' ? skipVal : takeVal;

    if (pickedVal < best) {
      sfx.error(soundEnabled);
      setFeedback(
        `Suboptimal! Skipping yields ${skipVal}, while Taking (dp[i-2] + val = ${prev2} + ${values[activeIdx]}) yields ${takeVal}. Pick max(${skipVal}, ${takeVal})!`
      );
      return;
    }

    sfx.step(soundEnabled);
    const next = [...dp1D];
    next[activeIdx] = best;
    setDp1D(next);

    if (activeIdx === values.length - 1) {
      setSolved(true);
      sfx.victory(soundEnabled);
      setFeedback(`DP Table complete! Optimal loot = dp[${values.length - 1}] = ${best} in O(N) time.`);
      onComplete();
    } else {
      setActiveIdx(activeIdx + 1);
      setFeedback(
        `Locked dp[${activeIdx}] = ${best} (${choice === 'take' ? `took ${values[activeIdx]} + dp[${activeIdx - 2}]` : `skipped, kept dp[${activeIdx - 1}]`}). Next cell: i=${activeIdx + 1}.`
      );
    }
  };

  const prev1 = activeIdx >= 1 ? dp1D[activeIdx - 1] || 0 : 0;
  const prev2 = activeIdx >= 2 ? dp1D[activeIdx - 2] || 0 : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/20 bg-slate-950/70 px-4 py-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Interactive Visual Lab — Dynamic Programming Recurrence Table
          </div>
          <h3 className="text-base font-bold text-slate-100">{config.title}</h3>
        </div>
        <button
          onClick={reset}
          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-cyan-400/50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      <div className="rounded-2xl border border-cyan-500/20 bg-[#080d18] p-5 space-y-6">
        {/* Vault Values Row */}
        <div>
          <div className="mb-2 text-xs uppercase tracking-wider text-slate-400">Vault Loot: nums[i]</div>
          <div className="flex flex-wrap justify-center gap-3 font-mono-code">
            {values.map((v, i) => (
              <div
                key={i}
                className={`flex h-16 w-16 flex-col items-center justify-center rounded-xl border ${
                  i === activeIdx && !solved
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200 arcane-glow-amber'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                <span className="text-[10px] text-slate-500">i={i}</span>
                <span className="text-lg font-bold">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* DP Table Row */}
        <div>
          <div className="mb-2 text-xs uppercase tracking-wider text-cyan-400">
            Memo / Tabulation Row: dp[i] = max(dp[i-1], dp[i-2] + nums[i])
          </div>
          <div className="flex flex-wrap justify-center gap-3 font-mono-code">
            {dp1D.map((cell, i) => {
              const isPred1 = !solved && i === activeIdx - 1;
              const isPred2 = !solved && i === activeIdx - 2;
              const isTarget = !solved && i === activeIdx;
              return (
                <div
                  key={i}
                  className={`flex h-16 w-16 flex-col items-center justify-center rounded-xl border transition ${
                    isTarget
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 arcane-glow-cyan animate-pulse'
                      : isPred1 || isPred2
                        ? 'border-violet-400 bg-violet-500/20 text-violet-200'
                        : cell !== null
                          ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-800 bg-slate-950/60 text-slate-600'
                  }`}
                >
                  <span className="text-[10px] text-slate-400">
                    {isPred1 ? 'dp[i-1]' : isPred2 ? 'dp[i-2]' : `dp[${i}]`}
                  </span>
                  <span className="text-lg font-bold">{cell === null ? '?' : cell}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Transition Choice Buttons */}
        {!solved && activeIdx < values.length && (
          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={() => handleChoose1D('skip')}
              className="rounded-xl border border-violet-400/50 bg-violet-500/15 px-5 py-3 font-mono-code text-sm font-semibold text-violet-200 hover:bg-violet-500/25 cursor-pointer"
            >
              Skip Vault {activeIdx} → keep dp[{activeIdx - 1}] = <strong>{prev1}</strong>
            </button>
            <button
              onClick={() => handleChoose1D('take')}
              className="rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-5 py-3 font-mono-code text-sm font-semibold text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
            >
              Take Vault {activeIdx} → dp[{activeIdx - 2}] ({prev2}) + {values[activeIdx]} ={' '}
              <strong>{prev2 + values[activeIdx]}</strong>
            </button>
          </div>
        )}
      </div>

      <div
        className={`rounded-xl border px-4 py-3 text-sm ${
          solved ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-slate-700/80 bg-slate-900/70 text-slate-300'
        }`}
      >
        <div className="font-medium">{feedback}</div>
        <div className="mt-1 text-xs text-slate-400">
          Invariant: {config.invariantHint} (Expected next: {activeIdx < values.length ? computeExpected1D(activeIdx) : 'Done'})
        </div>
      </div>
    </div>
  );
};

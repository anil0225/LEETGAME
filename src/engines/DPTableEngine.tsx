import React, { useEffect, useState } from 'react';
import { Grid2x2, Layers, RotateCcw } from 'lucide-react';
import { DPTableConfig, VisualSyncState } from '../types/game';
import { sfx } from '../lib/audio';

interface Props {
  config: DPTableConfig;
  soundEnabled: boolean;
  onComplete: () => void;
  onSyncChange?: (sync: VisualSyncState) => void;
}

export const DPTableEngine: React.FC<Props> = ({ config, soundEnabled, onComplete, onSyncChange }) => {
  const [subMode, setSubMode] = useState<'1d' | '2d'>(config.mode === 'dp-2d-paths' ? '2d' : '1d');

  // 1D House Robber state
  const values = config.values || [2, 7, 9, 3, 1, 8];
  const [dp1D, setDp1D] = useState<(number | null)[]>(() => values.map(() => null));
  const [activeIdx, setActiveIdx] = useState(0);

  // 2D Grid Unique Paths state (3x4 grid with 1 obsidian obstacle at (1, 1))
  const rows2D = 3;
  const cols2D = 4;
  const blockedKey = '1,1';
  const [grid2D, setGrid2D] = useState<(number | null)[][]>(() =>
    Array.from({ length: rows2D }, (_, r) =>
      Array.from({ length: cols2D }, (__, c) => (r === 0 && c === 0 ? 1 : `${r},${c}` === blockedKey ? 0 : null))
    )
  );
  const [activeCell, setActiveCell] = useState<[number, number]>([0, 1]);

  const [feedback, setFeedback] = useState(config.objective);
  const [solved, setSolved] = useState(false);

  const reset = (nextMode: '1d' | '2d' = subMode) => {
    setDp1D(values.map(() => null));
    setActiveIdx(0);
    setGrid2D(
      Array.from({ length: rows2D }, (_, r) =>
        Array.from({ length: cols2D }, (__, c) =>
          r === 0 && c === 0 ? 1 : `${r},${c}` === blockedKey ? 0 : null
        )
      )
    );
    setActiveCell([0, 1]);
    setSolved(false);
    setFeedback(
      nextMode === '1d'
        ? config.objective
        : '2D Grid DP: Fill each cell using dp[r][c] = top + left (avoiding the obsidian obstacle at (1,1))!'
    );
    onSyncChange?.({ activeIndices: [0], highlightMode: 'neutral' });
  };

  useEffect(() => {
    reset(subMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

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
      onSyncChange?.({ activeIndices: [activeIdx], highlightMode: 'error', stepPulse: Date.now() });
      setFeedback(
        `Suboptimal! Skipping yields ${skipVal}, while Taking (${prev2} + ${values[activeIdx]}) yields ${takeVal}. Pick max(${skipVal}, ${takeVal})!`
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
      onSyncChange?.({ activeIndices: [activeIdx], highlightMode: 'solved', stepPulse: Date.now() });
      setFeedback(`1D DP Table complete! Optimal loot = dp[${values.length - 1}] = ${best} in O(N) time.`);
      onComplete();
    } else {
      const nxt = activeIdx + 1;
      setActiveIdx(nxt);
      onSyncChange?.({ activeIndices: [nxt], windowRange: [0, activeIdx], highlightMode: 'good', stepPulse: Date.now() });
      setFeedback(`Locked dp[${activeIdx}] = ${best}. Next vault: i=${nxt}.`);
    }
  };

  const getNext2DCell = (r: number, c: number): [number, number] | null => {
    let nr = r;
    let nc = c + 1;
    while (nr < rows2D) {
      while (nc < cols2D) {
        if (`${nr},${nc}` !== blockedKey) return [nr, nc];
        nc++;
      }
      nr++;
      nc = 0;
    }
    return null;
  };

  const handlePick2DValue = (picked: number) => {
    if (solved) return;
    const [r, c] = activeCell;
    const top = r > 0 ? grid2D[r - 1][c] || 0 : 0;
    const left = c > 0 ? grid2D[r][c - 1] || 0 : 0;
    const expected = top + left;

    if (picked !== expected) {
      sfx.error(soundEnabled);
      setFeedback(`Not ${picked}! dp[${r}][${c}] = top (${top}) + left (${left}) = ${expected}.`);
      return;
    }

    sfx.step(soundEnabled);
    const nextGrid = grid2D.map((row) => [...row]);
    nextGrid[r][c] = expected;
    setGrid2D(nextGrid);

    const nxt = getNext2DCell(r, c);
    if (!nxt) {
      setSolved(true);
      sfx.victory(soundEnabled);
      onSyncChange?.({ highlightMode: 'solved', stepPulse: Date.now() });
      setFeedback(`2D DP Matrix mastered! Total unique paths to (${rows2D - 1}, ${cols2D - 1}) = ${expected}.`);
      onComplete();
    } else {
      setActiveCell(nxt);
      onSyncChange?.({ activeIndices: [nxt[1]], highlightMode: 'good', stepPulse: Date.now() });
      setFeedback(`Locked dp[${r}][${c}] = ${expected} (${top} + ${left}). Next cell: (${nxt[0]}, ${nxt[1]}).`);
    }
  };

  const prev1 = activeIdx >= 1 ? dp1D[activeIdx - 1] || 0 : 0;
  const prev2 = activeIdx >= 2 ? dp1D[activeIdx - 2] || 0 : 0;
  const [ar, ac] = activeCell;
  const top2D = ar > 0 ? grid2D[ar - 1][ac] || 0 : 0;
  const left2D = ac > 0 ? grid2D[ar][ac - 1] || 0 : 0;
  const exp2D = top2D + left2D;
  const choices2D = Array.from(new Set([exp2D, Math.max(1, exp2D + 1), Math.max(0, exp2D - 1), top2D * left2D + 1]))
    .slice(0, 3)
    .sort((a, b) => a - b);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/20 bg-slate-950/70 px-4 py-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Interactive Visual Lab — Dynamic Programming ({subMode === '1d' ? '1D Tabulation' : '2D Matrix'})
          </div>
          <h3 className="text-base font-bold text-slate-100">
            {subMode === '1d' ? config.title : '2D Grid Paths With Obstacles'}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-xs font-semibold">
            <button
              onClick={() => {
                setSubMode('1d');
                reset('1d');
              }}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer ${
                subMode === '1d' ? 'bg-violet-500/25 text-violet-200' : 'text-slate-400'
              }`}
            >
              <Layers className="h-3.5 w-3.5" /> 1D DP
            </button>
            <button
              onClick={() => {
                setSubMode('2d');
                reset('2d');
              }}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer ${
                subMode === '2d' ? 'bg-cyan-500/25 text-cyan-200' : 'text-slate-400'
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5" /> 2D Matrix DP
            </button>
          </div>
          <button
            onClick={() => reset(subMode)}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-cyan-400/50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {subMode === '1d' ? (
        <div className="rounded-2xl border border-cyan-500/20 bg-[#080d18] p-5 space-y-6">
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

          <div>
            <div className="mb-2 text-xs uppercase tracking-wider text-cyan-400">
              dp[i] = max(dp[i-1], dp[i-2] + nums[i])
            </div>
            <div className="flex flex-wrap justify-center gap-3 font-mono-code">
              {dp1D.map((cell, i) => {
                const isPred = !solved && (i === activeIdx - 1 || i === activeIdx - 2);
                const isTarget = !solved && i === activeIdx;
                return (
                  <div
                    key={i}
                    className={`flex h-16 w-16 flex-col items-center justify-center rounded-xl border transition ${
                      isTarget
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 arcane-glow-cyan animate-pulse'
                        : isPred
                          ? 'border-violet-400 bg-violet-500/20 text-violet-200'
                          : cell !== null
                            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                            : 'border-slate-800 bg-slate-950/60 text-slate-600'
                    }`}
                  >
                    <span className="text-[10px] text-slate-400">dp[{i}]</span>
                    <span className="text-lg font-bold">{cell === null ? '?' : cell}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {!solved && activeIdx < values.length && (
            <div className="flex flex-wrap justify-center gap-4">
              <button
                onClick={() => handleChoose1D('skip')}
                className="rounded-xl border border-violet-400/50 bg-violet-500/15 px-5 py-3 font-mono-code text-sm font-semibold text-violet-200 hover:bg-violet-500/25 cursor-pointer"
              >
                Skip → keep dp[{activeIdx - 1}] = <strong>{prev1}</strong>
              </button>
              <button
                onClick={() => handleChoose1D('take')}
                className="rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-5 py-3 font-mono-code text-sm font-semibold text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
              >
                Take → dp[{activeIdx - 2}] ({prev2}) + {values[activeIdx]} = <strong>{prev2 + values[activeIdx]}</strong>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-cyan-500/20 bg-[#080d18] p-5 space-y-5">
          <div className="text-center text-xs uppercase tracking-wider text-cyan-400">
            2D Recurrence: dp[r][c] = dp[r-1][c] (Top) + dp[r][c-1] (Left)
          </div>
          <div className="flex justify-center">
            <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${cols2D}, minmax(0, 1fr))` }}>
              {grid2D.map((row, r) =>
                row.map((val, c) => {
                  const isBlocked = `${r},${c}` === blockedKey;
                  const isTarget = !solved && r === ar && c === ac;
                  const isPred = !solved && ((r === ar - 1 && c === ac) || (r === ar && c === ac - 1));
                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`flex h-16 w-16 flex-col items-center justify-center rounded-xl border font-mono-code transition ${
                        isBlocked
                          ? 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                          : isTarget
                            ? 'border-cyan-400 bg-cyan-500/25 text-cyan-100 arcane-glow-cyan animate-pulse'
                            : isPred
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : val !== null
                                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                                : 'border-slate-800 bg-slate-950/60 text-slate-600'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400">{isBlocked ? 'WALL' : `(${r},${c})`}</span>
                      <span className="text-lg font-bold">{isBlocked ? '0' : val === null ? '?' : val}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {!solved && (
            <div className="flex flex-wrap items-center justify-center gap-3 font-mono-code">
              <span className="text-xs text-slate-400">
                dp[{ar}][{ac}] = Top ({top2D}) + Left ({left2D}) =
              </span>
              {choices2D.map((opt) => (
                <button
                  key={opt}
                  onClick={() => handlePick2DValue(opt)}
                  className="rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-5 py-2 text-sm font-bold text-cyan-100 hover:bg-cyan-500/30 cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div
        className={`rounded-xl border px-4 py-3 text-sm ${
          solved ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-slate-700/80 bg-slate-900/70 text-slate-300'
        }`}
      >
        <div className="font-medium">{feedback}</div>
        <div className="mt-1 text-xs text-slate-400">Invariant: {config.invariantHint}</div>
      </div>
    </div>
  );
};

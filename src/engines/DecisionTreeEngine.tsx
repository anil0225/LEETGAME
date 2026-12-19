import React, { useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Scissors, Undo2 } from 'lucide-react';
import { DecisionTreeConfig } from '../types/game';
import { sfx } from '../lib/audio';

interface Props {
  config: DecisionTreeConfig;
  soundEnabled: boolean;
  onComplete: () => void;
}

export const DecisionTreeEngine: React.FC<Props> = ({ config, soundEnabled, onComplete }) => {
  const [path, setPath] = useState<number[]>([]);
  const [foundCombos, setFoundCombos] = useState<string[]>([]);
  const [prunedCount, setPrunedCount] = useState(0);
  const [feedback, setFeedback] = useState(config.objective);
  const [solved, setSolved] = useState(false);

  const allValidCombos = useMemo(() => {
    const res: string[] = [];
    const sorted = [...config.candidates].sort((a, b) => a - b);
    const dfs = (start: number, rem: number, cur: number[]) => {
      if (rem === 0) {
        res.push(cur.join('+'));
        return;
      }
      for (let i = start; i < sorted.length; i++) {
        if (sorted[i] > rem) break;
        cur.push(sorted[i]);
        dfs(i, rem - sorted[i], cur);
        cur.pop();
      }
    };
    dfs(0, config.target, []);
    return res;
  }, [config.candidates, config.target]);

  const reset = () => {
    setPath([]);
    setFoundCombos([]);
    setPrunedCount(0);
    setFeedback(config.objective);
    setSolved(false);
  };

  useEffect(() => {
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  const currentSum = path.reduce((a, b) => a + b, 0);
  const lastVal = path.length > 0 ? path[path.length - 1] : -Infinity;

  const handleChoose = (val: number) => {
    if (solved) return;
    if (val < lastVal) {
      sfx.error(soundEnabled);
      setFeedback(`To prevent duplicate permutations, only pick candidates >= ${lastVal}!`);
      return;
    }
    const nextPath = [...path, val];
    const nextSum = currentSum + val;
    setPath(nextPath);
    if (nextSum > config.target) {
      sfx.error(soundEnabled);
      setFeedback(`Sum ${nextSum} > target ${config.target}! Click "Prune & Backtrack" to pop ${val}.`);
      return;
    }
    sfx.step(soundEnabled);
    if (nextSum === config.target) {
      const key = nextPath.join('+');
      if (!foundCombos.includes(key)) {
        const nextFound = [...foundCombos, key];
        setFoundCombos(nextFound);
        if (nextFound.length >= allValidCombos.length) {
          setSolved(true);
          sfx.victory(soundEnabled);
          setFeedback(
            `All ${allValidCombos.length} unique combinations harvested via Choose -> Explore -> Backtrack!`
          );
          onComplete();
          return;
        }
        setFeedback(`Harvested [${nextPath.join(', ')}] = ${config.target}! Now Backtrack to explore other branches.`);
      } else {
        setFeedback(`Already harvested [${nextPath.join(', ')}]. Backtrack to find remaining combinations.`);
      }
    } else {
      setFeedback(`Chose ${val}. Current sum = ${nextSum}/${config.target}. Keep choosing or backtrack!`);
    }
  };

  const handleBacktrack = (isPrune: boolean) => {
    if (path.length === 0) return;
    sfx.step(soundEnabled);
    const popped = path[path.length - 1];
    setPath(path.slice(0, -1));
    if (isPrune) setPrunedCount((c) => c + 1);
    setFeedback(`${isPrune ? 'Pruned dead branch & popped' : 'Backtracked & popped'} ${popped}. Ready to explore next candidate!`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/20 bg-slate-950/70 px-4 py-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Interactive Visual Lab — Backtracking Decision Tree
          </div>
          <h3 className="text-base font-bold text-slate-100">{config.title}</h3>
        </div>
        <div className="flex items-center gap-2 font-mono-code text-xs">
          <span className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-amber-300">
            Target = {config.target}
          </span>
          <button
            onClick={reset}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-300 hover:border-cyan-400/50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-cyan-500/20 bg-[#080d18] p-5 space-y-5">
        {/* Current Active Recursion Path */}
        <div className="flex flex-col items-center gap-3">
          <div className="text-xs uppercase tracking-wider text-slate-400">Active Recursion Path (Call Stack)</div>
          <div className="flex flex-wrap items-center justify-center gap-2 font-mono-code">
            <span className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-400">
              root (0)
            </span>
            {path.map((v, i) => (
              <React.Fragment key={i}>
                <span className="text-cyan-500">→</span>
                <span
                  className={`rounded-lg border px-3 py-1.5 text-sm font-bold ${
                    currentSum > config.target
                      ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                      : currentSum === config.target
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                  }`}
                >
                  +{v}
                </span>
              </React.Fragment>
            ))}
          </div>
          <div className="font-mono-code text-sm">
            Sum:{' '}
            <strong
              className={
                currentSum > config.target
                  ? 'text-rose-400'
                  : currentSum === config.target
                    ? 'text-emerald-400'
                    : 'text-amber-300'
              }
            >
              {currentSum}
            </strong>{' '}
            / {config.target}
          </div>
        </div>

        {/* Candidate Choices */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {config.candidates.map((c) => (
            <button
              key={c}
              disabled={solved || currentSum >= config.target}
              onClick={() => handleChoose(c)}
              className="rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2.5 font-mono-code text-sm font-semibold text-cyan-100 hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
            >
              Choose +{c}
            </button>
          ))}

          {currentSum > config.target ? (
            <button
              onClick={() => handleBacktrack(true)}
              className="flex items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-500/20 px-4 py-2.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
            >
              <Scissors className="h-4 w-4" /> Prune &amp; Backtrack
            </button>
          ) : (
            <button
              disabled={path.length === 0 || solved}
              onClick={() => handleBacktrack(false)}
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="h-4 w-4" /> Backtrack (Pop)
            </button>
          )}
        </div>

        {/* Harvested Solutions */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="uppercase tracking-wider text-emerald-400">
              Harvested Combinations ({foundCombos.length}/{allValidCombos.length})
            </span>
            <span className="font-mono-code text-slate-400">Branches Pruned: {prunedCount}</span>
          </div>
          <div className="flex flex-wrap gap-2 font-mono-code text-xs">
            {foundCombos.length === 0 ? (
              <span className="text-slate-500">[ none yet — build a path summing to {config.target} ]</span>
            ) : (
              foundCombos.map((combo) => (
                <span
                  key={combo}
                  className="flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-emerald-200"
                >
                  <Check className="h-3 w-3" /> [{combo.split('+').join(', ')}]
                </span>
              ))
            )}
          </div>
        </div>
      </div>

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

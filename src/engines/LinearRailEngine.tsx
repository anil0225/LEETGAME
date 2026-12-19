import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { LinearRailConfig, VisualSyncState } from '../types/game';
import { sfx } from '../lib/audio';

interface Props {
  config: LinearRailConfig;
  soundEnabled: boolean;
  onComplete: () => void;
  onSyncChange?: (sync: VisualSyncState) => void;
}

export const LinearRailEngine: React.FC<Props> = ({ config, soundEnabled, onComplete, onSyncChange }) => {
  const arr = config.array;
  const n = arr.length;

  // Shared state across linear rail modes
  const [steps, setSteps] = useState(0);
  const [feedback, setFeedback] = useState<string>(config.objective);
  const [solved, setSolved] = useState(false);

  // Mode-specific states
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(config.mode === 'two-pointers-sum' || config.mode === 'binary-search' ? n - 1 : 0);
  const [runningMax, setRunningMax] = useState<number>(-Infinity);
  const [peakCount, setPeakCount] = useState(0);
  const [seenMap, setSeenMap] = useState<Record<number, number>>({});
  const [bestWinLen, setBestWinLen] = useState<number>(Infinity);
  const [prefixBuilt, setPrefixBuilt] = useState<number[]>([0]);
  const [prefixPickA, setPrefixPickA] = useState<number | null>(null);
  const [prefixPickB, setPrefixPickB] = useState<number | null>(null);
  const [midRevealed, setMidRevealed] = useState<number | null>(null);
  const [farthest, setFarthest] = useState(0);
  const [currentEnd, setCurrentEnd] = useState(0);
  const [jumps, setJumps] = useState(0);
  const [xorAcc, setXorAcc] = useState(0);

  const reset = () => {
    setSteps(0);
    setFeedback(config.objective);
    setSolved(false);
    setIdx(0);
    setLeft(0);
    setRight(config.mode === 'two-pointers-sum' || config.mode === 'binary-search' ? n - 1 : 0);
    setRunningMax(-Infinity);
    setPeakCount(0);
    setSeenMap({});
    setBestWinLen(Infinity);
    setPrefixBuilt([0]);
    setPrefixPickA(null);
    setPrefixPickB(null);
    setMidRevealed(null);
    setFarthest(0);
    setCurrentEnd(0);
    setJumps(0);
    setXorAcc(0);
  };

  useEffect(() => {
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  // Live-sync active pointer indices & window bounds into the 3D Data Hologram
  useEffect(() => {
    if (solved) {
      onSyncChange?.({ highlightMode: 'solved', windowRange: [0, n - 1] });
      return;
    }
    if (config.mode === 'sliding-window-sum') {
      onSyncChange?.({ activeIndices: [left, right], windowRange: [left, right], highlightMode: 'good' });
    } else if (config.mode === 'two-pointers-sum') {
      onSyncChange?.({ activeIndices: [left, right], highlightMode: 'neutral' });
    } else if (config.mode === 'binary-search') {
      onSyncChange?.({ activeIndices: [Math.floor((left + right) / 2)], windowRange: [left, right], highlightMode: 'neutral' });
    } else {
      onSyncChange?.({ activeIndices: [idx], highlightMode: 'neutral' });
    }
  }, [idx, left, right, solved, config.mode, n, onSyncChange]);

  const winSum = useMemo(() => {
    if (config.mode !== 'sliding-window-sum') return 0;
    let s = 0;
    for (let i = left; i <= right && i < n; i++) s += arr[i];
    return s;
  }, [arr, config.mode, left, right, n]);

  const optimalSlidingLen = useMemo(() => {
    if (config.mode !== 'sliding-window-sum') return 1;
    let best = Infinity;
    let l = 0;
    let sum = 0;
    for (let r = 0; r < n; r++) {
      sum += arr[r];
      while (sum >= config.target) {
        best = Math.min(best, r - l + 1);
        sum -= arr[l++];
      }
    }
    return best === Infinity ? n : best;
  }, [arr, config.mode, config.target, n]);

  const completeNow = (msg: string) => {
    setSolved(true);
    setFeedback(msg);
    sfx.victory(soundEnabled);
    onComplete();
  };

  // --- Mode Handlers ---
  const handleBasicsStep = (isPeak: boolean) => {
    if (solved || idx >= n) return;
    const val = arr[idx];
    const actuallyPeak = val > runningMax;
    if (isPeak !== actuallyPeak) {
      sfx.error(soundEnabled);
      setFeedback(
        actuallyPeak
          ? `${val} IS greater than current max (${runningMax === -Infinity ? '-∞' : runningMax})! Click "New Peak!".`
          : `${val} is NOT greater than current max (${runningMax}). Click "Skip & Advance".`
      );
      return;
    }
    sfx.step(soundEnabled);
    setSteps((s) => s + 1);
    const nextMax = actuallyPeak ? val : runningMax;
    const nextPeaks = actuallyPeak ? peakCount + 1 : peakCount;
    setRunningMax(nextMax);
    setPeakCount(nextPeaks);
    if (idx === n - 1) {
      completeNow(`Single O(N) pass complete! You tracked ${nextPeaks} running peaks without nested loops.`);
    } else {
      setIdx(idx + 1);
      setFeedback(actuallyPeak ? `New peak locked: ${val}! Advancing pointer i -> ${idx + 1}.` : `Skipped ${val}. Advancing i -> ${idx + 1}.`);
    }
  };

  const handleHashAction = (action: 'store' | 'strike') => {
    if (solved || idx >= n) return;
    const val = arr[idx];
    const comp = config.target - val;
    const compExists = Object.prototype.hasOwnProperty.call(seenMap, comp);

    if (action === 'strike') {
      if (compExists) {
        setSteps((s) => s + 1);
        completeNow(
          `Complement struck in O(1)! arr[${seenMap[comp]}] (${comp}) + arr[${idx}] (${val}) = ${config.target}.`
        );
      } else {
        sfx.error(soundEnabled);
        setFeedback(`Complement ${comp} is NOT in the Hash Map yet. Store ${val} -> idx ${idx} first!`);
      }
      return;
    }

    if (compExists) {
      sfx.error(soundEnabled);
      setFeedback(`Wait! Complement ${comp} is ALREADY in your Hash Map at index ${seenMap[comp]}! Strike it now!`);
      return;
    }
    sfx.step(soundEnabled);
    setSteps((s) => s + 1);
    setSeenMap((m) => ({ ...m, [val]: idx }));
    if (idx < n - 1) {
      setIdx(idx + 1);
      setFeedback(`Stored { ${val}: ${idx} } in O(1). Scanning index ${idx + 1}...`);
    }
  };

  const handleTwoPointerMove = (dir: 'left' | 'right' | 'lock') => {
    if (solved) return;
    const sum = arr[left] + arr[right];
    if (dir === 'lock') {
      if (sum === config.target) {
        setSteps((s) => s + 1);
        completeNow(`Locked! arr[${left}] (${arr[left]}) + arr[${right}] (${arr[right]}) = ${config.target} in O(N) time.`);
      } else {
        sfx.error(soundEnabled);
        setFeedback(`Sum is ${sum}, not ${config.target}. Move ${sum < config.target ? 'L →' : '← R'} to adjust.`);
      }
      return;
    }
    if (dir === 'left') {
      if (sum > config.target) {
        sfx.error(soundEnabled);
        setFeedback(`Sum ${sum} is ALREADY > ${config.target}! Moving L right makes it even bigger—move R left instead.`);
        return;
      }
      if (left + 1 >= right) return;
      sfx.step(soundEnabled);
      setSteps((s) => s + 1);
      setLeft(left + 1);
      setFeedback(`Moved L -> ${left + 1} because sum ${sum} was too small.`);
    } else {
      if (sum < config.target) {
        sfx.error(soundEnabled);
        setFeedback(`Sum ${sum} is ALREADY < ${config.target}! Moving R left makes it smaller—move L right instead.`);
        return;
      }
      if (right - 1 <= left) return;
      sfx.step(soundEnabled);
      setSteps((s) => s + 1);
      setRight(right - 1);
      setFeedback(`Moved R -> ${right - 1} because sum ${sum} was too large.`);
    }
  };

  const handleSlidingAction = (action: 'expand' | 'shrink' | 'claim') => {
    if (solved) return;
    if (action === 'expand') {
      if (right >= n - 1) {
        sfx.error(soundEnabled);
        setFeedback('R is already at the end of the array! Shrink L or claim your best valid window.');
        return;
      }
      sfx.step(soundEnabled);
      setSteps((s) => s + 1);
      const nextR = right + 1;
      setRight(nextR);
      let nextSum = 0;
      for (let i = left; i <= nextR; i++) nextSum += arr[i];
      if (nextSum >= config.target) {
        setBestWinLen((b) => Math.min(b, nextR - left + 1));
        setFeedback(`Window [${left}..${nextR}] sum = ${nextSum} >= ${config.target}! Try shrinking L to tighten it.`);
      } else {
        setFeedback(`Expanded R -> ${nextR}. Window sum = ${nextSum} (need >= ${config.target}).`);
      }
    } else if (action === 'shrink') {
      if (winSum < config.target) {
        sfx.error(soundEnabled);
        setFeedback(`Window sum ${winSum} < ${config.target}. Expand R first before shrinking L!`);
        return;
      }
      if (left >= right) {
        setBestWinLen(1);
        completeNow(`Found minimal valid window of length 1 (optimal = ${optimalSlidingLen})!`);
        return;
      }
      sfx.step(soundEnabled);
      setSteps((s) => s + 1);
      const curLen = right - left + 1;
      const updatedBest = Math.min(bestWinLen, curLen);
      setBestWinLen(updatedBest);
      const nextL = left + 1;
      setLeft(nextL);
      let nextSum = 0;
      for (let i = nextL; i <= right; i++) nextSum += arr[i];
      if (nextSum >= config.target) {
        setBestWinLen((b) => Math.min(b, right - nextL + 1));
      }
      setFeedback(`Shrunk L -> ${nextL}. Current sum = ${nextSum}, best valid length = ${Math.min(updatedBest, nextSum >= config.target ? right - nextL + 1 : Infinity)}.`);
    } else {
      const currentBest = winSum >= config.target ? Math.min(bestWinLen, right - left + 1) : bestWinLen;
      if (currentBest <= optimalSlidingLen) {
        completeNow(`Optimal window mastered! Shortest length >= ${config.target} is ${optimalSlidingLen} (O(N) amortized).`);
      } else {
        sfx.error(soundEnabled);
        setFeedback(`A shorter valid window (length ${optimalSlidingLen}) exists! Keep sliding R right and shrinking L.`);
      }
    }
  };

  const handlePrefixAction = (prefixIdx: number) => {
    if (solved) return;
    // Phase 1: build prefix array one step at a time
    if (prefixBuilt.length <= n) {
      const expectedNext = prefixBuilt[prefixBuilt.length - 1] + arr[prefixBuilt.length - 1];
      sfx.step(soundEnabled);
      setSteps((s) => s + 1);
      const next = [...prefixBuilt, expectedNext];
      setPrefixBuilt(next);
      if (next.length === n + 1) {
        setFeedback(`Prefix table forged! Now compute sum(arr[1..${config.target}]) in O(1) by clicking P[${config.target + 1}] and P[1].`);
      } else {
        setFeedback(`P[${next.length - 1}] = P[${next.length - 2}] + arr[${next.length - 2}] = ${expectedNext}.`);
      }
      return;
    }
    // Phase 2: pick P[R+1] and P[L] for range [1..target]
    const needR1 = config.target + 1;
    const needL = 1;
    if (prefixPickA === null) {
      setPrefixPickA(prefixIdx);
      sfx.step(soundEnabled);
      setFeedback(`Selected P[${prefixIdx}] = ${prefixBuilt[prefixIdx]}. Now click the second prefix boundary to subtract.`);
    } else {
      setPrefixPickB(prefixIdx);
      setSteps((s) => s + 1);
      const pair = [prefixPickA, prefixIdx].sort((a, b) => a - b);
      if (pair[0] === needL && pair[1] === needR1) {
        const ans = prefixBuilt[needR1] - prefixBuilt[needL];
        completeNow(`O(1) Range Query! P[${needR1}] (${prefixBuilt[needR1]}) - P[${needL}] (${prefixBuilt[needL]}) = ${ans}.`);
      } else {
        sfx.error(soundEnabled);
        setPrefixPickA(null);
        setPrefixPickB(null);
        setFeedback(`For inclusive range [1..${config.target}], subtract P[L] (P[1]) from P[R+1] (P[${needR1}]). Try again!`);
      }
    }
  };

  const handleBinarySearch = (action: 'probe' | 'left' | 'right') => {
    if (solved) return;
    const mid = Math.floor((left + right) / 2);
    if (action === 'probe') {
      sfx.step(soundEnabled);
      setSteps((s) => s + 1);
      setMidRevealed(mid);
      if (arr[mid] === config.target) {
        completeNow(`Target ${config.target} struck at index ${mid} in just ${steps + 1} probes — O(log N)!`);
      } else {
        setFeedback(`Probed mid=${mid} (val=${arr[mid]}). Target is ${config.target} — discard the impossible half!`);
      }
      return;
    }
    if (midRevealed === null) {
      sfx.error(soundEnabled);
      setFeedback('Click "Probe mid" first to inspect the midpoint!');
      return;
    }
    if (action === 'left') {
      if (arr[mid] < config.target) {
        sfx.error(soundEnabled);
        setFeedback(`arr[${mid}]=${arr[mid]} < ${config.target}, so target MUST be to the right! Go Right.`);
        return;
      }
      sfx.step(soundEnabled);
      setRight(mid - 1);
      setMidRevealed(null);
      setFeedback(`Eliminated right half [${mid}..${right}]. New range: [${left}..${mid - 1}].`);
    } else {
      if (arr[mid] > config.target) {
        sfx.error(soundEnabled);
        setFeedback(`arr[${mid}]=${arr[mid]} > ${config.target}, so target MUST be to the left! Go Left.`);
        return;
      }
      sfx.step(soundEnabled);
      setLeft(mid + 1);
      setMidRevealed(null);
      setFeedback(`Eliminated left half [${left}..${mid}]. New range: [${mid + 1}..${right}].`);
    }
  };

  const handleGreedyStep = () => {
    if (solved) return;
    sfx.step(soundEnabled);
    setSteps((s) => s + 1);
    const nextFarthest = Math.max(farthest, idx + arr[idx]);
    let nextJumps = jumps;
    let nextEnd = currentEnd;
    let msg = `At i=${idx} (jump=${arr[idx]}): farthest reach = max(${farthest}, ${idx + arr[idx]}) = ${nextFarthest}.`;
    if (idx === currentEnd && idx < n - 1) {
      nextJumps += 1;
      nextEnd = nextFarthest;
      msg += ` Frontier reached! Committed Jump #${nextJumps} -> new window end = ${nextEnd}.`;
    }
    setFarthest(nextFarthest);
    setJumps(nextJumps);
    setCurrentEnd(nextEnd);
    if (nextEnd >= n - 1) {
      completeNow(`Goal reached in minimum ${nextJumps} jumps with O(N) Greedy frontier expansion!`);
    } else {
      setIdx(idx + 1);
      setFeedback(msg);
    }
  };

  const handleXorStep = () => {
    if (solved || idx >= n) return;
    sfx.step(soundEnabled);
    setSteps((s) => s + 1);
    const nextAcc = xorAcc ^ arr[idx];
    setXorAcc(nextAcc);
    if (idx === n - 1) {
      completeNow(`All duplicate pairs canceled (x ^ x = 0)! Unique key revealed: ${nextAcc} in O(1) space.`);
    } else {
      setIdx(idx + 1);
      setFeedback(`XORed ${arr[idx]} (${arr[idx].toString(2).padStart(4, '0')}₂) -> Accumulator = ${nextAcc} (${nextAcc.toString(2).padStart(4, '0')}₂).`);
    }
  };

  const currentMid = Math.floor((left + right) / 2);

  return (
    <div className="space-y-5">
      {/* Header & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/20 bg-slate-950/70 px-4 py-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Interactive Visual Lab — Linear Rail
          </div>
          <h3 className="text-base font-bold text-slate-100">{config.title}</h3>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono-code">
          {(config.mode === 'hash-complement' ||
            config.mode === 'two-pointers-sum' ||
            config.mode === 'sliding-window-sum' ||
            config.mode === 'binary-search') && (
            <span className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-amber-300">
              TARGET = {config.target}
            </span>
          )}
          <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-300">
            Steps: {steps}
          </span>
          <button
            onClick={reset}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Glowing Array Rail */}
      <div className="rounded-2xl border border-cyan-500/20 bg-[#080d18] p-5">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {arr.map((val, i) => {
            const isActiveIdx =
              (config.mode === 'basics-lookup' ||
                config.mode === 'hash-complement' ||
                config.mode === 'greedy-jump' ||
                config.mode === 'bit-xor') &&
              i === idx;
            const isLeft = (config.mode === 'two-pointers-sum' || config.mode === 'sliding-window-sum' || config.mode === 'binary-search') && i === left;
            const isRight = (config.mode === 'two-pointers-sum' || config.mode === 'sliding-window-sum' || config.mode === 'binary-search') && i === right;
            const inWindow = config.mode === 'sliding-window-sum' && i >= left && i <= right;
            const outOfBsRange = config.mode === 'binary-search' && (i < left || i > right);
            const isMid = config.mode === 'binary-search' && i === currentMid && !outOfBsRange;
            const inGreedyReach = config.mode === 'greedy-jump' && i <= farthest && i > idx;

            return (
              <motion.div
                key={i}
                layout
                className={`relative flex h-20 w-16 flex-col items-center justify-center rounded-xl border font-mono-code transition-all ${
                  outOfBsRange
                    ? 'border-slate-800/60 bg-slate-950/40 text-slate-600 opacity-40'
                    : isMid && midRevealed === i
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200 arcane-glow-amber scale-105'
                      : isActiveIdx || isLeft || isRight
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 arcane-glow-cyan scale-105'
                        : inWindow
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                          : inGreedyReach
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                            : 'border-slate-700/80 bg-slate-900/90 text-slate-200'
                }`}
              >
                <span className="text-[10px] text-slate-500">[{i}]</span>
                <span className="text-lg font-bold">{val}</span>
                {config.mode === 'bit-xor' && (
                  <span className="text-[9px] text-cyan-400/80">{val.toString(2).padStart(4, '0')}</span>
                )}
                <div className="absolute -bottom-5 flex gap-1 text-[10px] font-bold">
                  {isActiveIdx && <span className="text-cyan-400">i</span>}
                  {isLeft && <span className="text-cyan-400">L</span>}
                  {isRight && <span className="text-amber-400">R</span>}
                  {isMid && <span className="text-emerald-400">mid</span>}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Mode-specific Auxiliary Visualizers */}
        {config.mode === 'basics-lookup' && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm font-mono-code">
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-amber-200">
              runningMax = {runningMax === -Infinity ? '-∞' : runningMax}
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-emerald-200">
              peaksFound = {peakCount}
            </div>
          </div>
        )}

        {config.mode === 'hash-complement' && (
          <div className="mt-8 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
              <span className="uppercase tracking-wider text-cyan-400">Arcane Hash Map (O(1) Lookup)</span>
              <span className="font-mono-code">
                Need complement: <strong className="text-amber-300">{config.target - arr[idx]}</strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-2 font-mono-code text-xs">
              {Object.keys(seenMap).length === 0 ? (
                <span className="text-slate-500">{'{ empty }'}</span>
              ) : (
                Object.entries(seenMap).map(([k, v]) => (
                  <span
                    key={k}
                    className={`rounded-md border px-2.5 py-1 ${
                      Number(k) === config.target - arr[idx]
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 animate-pulse'
                        : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {k} → idx {v}
                  </span>
                ))
              )}
            </div>
          </div>
        )}

        {config.mode === 'two-pointers-sum' && (
          <div className="mt-8 flex items-center justify-center gap-4 font-mono-code text-sm">
            <span className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5">
              arr[L] + arr[R] = <strong className="text-cyan-300">{arr[left]} + {arr[right]} = {arr[left] + arr[right]}</strong>
            </span>
            <span className="text-xs text-slate-400">
              ({arr[left] + arr[right] === config.target ? 'EXACT MATCH!' : arr[left] + arr[right] < config.target ? 'Too small' : 'Too large'})
            </span>
          </div>
        )}

        {config.mode === 'sliding-window-sum' && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 font-mono-code text-xs">
            <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-200">
              Window [{left}..{right}] Sum = {winSum}
            </span>
            <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-amber-200">
              Best Valid Length = {bestWinLen === Infinity ? '∞' : bestWinLen}
            </span>
          </div>
        )}

        {config.mode === 'prefix-range' && (
          <div className="mt-8 space-y-2">
            <div className="text-center text-xs uppercase tracking-wider text-amber-400">
              Prefix Sum Array P[0..{n}] {prefixBuilt.length <= n ? '(Click "Forge Next Prefix")' : '(Click two P[i] cells to answer sum(arr[1..' + config.target + ']))'}
            </div>
            <div className="flex flex-wrap justify-center gap-2 font-mono-code">
              {prefixBuilt.map((pVal, pi) => {
                const picked = prefixPickA === pi || prefixPickB === pi;
                return (
                  <button
                    key={pi}
                    disabled={prefixBuilt.length <= n}
                    onClick={() => handlePrefixAction(pi)}
                    className={`flex h-14 w-14 flex-col items-center justify-center rounded-lg border text-sm transition ${
                      picked
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : prefixBuilt.length > n
                          ? 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:border-amber-300 cursor-pointer'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <span className="text-[10px] text-slate-400">P[{pi}]</span>
                    <span className="font-bold">{pVal}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {config.mode === 'greedy-jump' && (
          <div className="mt-8 flex flex-wrap justify-center gap-4 font-mono-code text-xs">
            <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-amber-200">
              farthestReach = {farthest}
            </span>
            <span className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-cyan-200">
              currentWindowEnd = {currentEnd}
            </span>
            <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-200">
              jumps = {jumps}
            </span>
          </div>
        )}

        {config.mode === 'bit-xor' && (
          <div className="mt-8 flex items-center justify-center gap-4 font-mono-code text-sm">
            <div className="rounded-xl border border-violet-500/40 bg-violet-500/15 px-4 py-2 text-violet-200">
              XOR Accumulator: <strong>{xorAcc}</strong>{' '}
              <span className="text-violet-400">({xorAcc.toString(2).padStart(4, '0')}₂)</span>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {config.mode === 'basics-lookup' && (
          <>
            <button
              disabled={solved}
              onClick={() => handleBasicsStep(true)}
              className="flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" /> New Peak! (Update Max)
            </button>
            <button
              disabled={solved}
              onClick={() => handleBasicsStep(false)}
              className="flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" /> Skip &amp; Advance i
            </button>
          </>
        )}

        {config.mode === 'hash-complement' && (
          <>
            <button
              disabled={solved}
              onClick={() => handleHashAction('store')}
              className="rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
            >
              Store {arr[idx]} in Map &amp; Advance
            </button>
            <button
              disabled={solved}
              onClick={() => handleHashAction('strike')}
              className="flex items-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40 cursor-pointer"
            >
              <Zap className="h-4 w-4" /> Strike Complement ({config.target - arr[idx]})!
            </button>
          </>
        )}

        {config.mode === 'two-pointers-sum' && (
          <>
            <button
              disabled={solved}
              onClick={() => handleTwoPointerMove('left')}
              className="flex items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
            >
              Move L Right <ArrowRight className="h-4 w-4" />
            </button>
            <button
              disabled={solved}
              onClick={() => handleTwoPointerMove('lock')}
              className="flex items-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" /> Lock Target Pair
            </button>
            <button
              disabled={solved}
              onClick={() => handleTwoPointerMove('right')}
              className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" /> Move R Left
            </button>
          </>
        )}

        {config.mode === 'sliding-window-sum' && (
          <>
            <button
              disabled={solved}
              onClick={() => handleSlidingAction('expand')}
              className="rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
            >
              Expand R →
            </button>
            <button
              disabled={solved}
              onClick={() => handleSlidingAction('shrink')}
              className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40 cursor-pointer"
            >
              Shrink L →
            </button>
            <button
              disabled={solved}
              onClick={() => handleSlidingAction('claim')}
              className="rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40 cursor-pointer"
            >
              Claim Optimal Window
            </button>
          </>
        )}

        {config.mode === 'prefix-range' && prefixBuilt.length <= n && (
          <button
            disabled={solved}
            onClick={() => handlePrefixAction(prefixBuilt.length)}
            className="rounded-xl border border-amber-400/50 bg-amber-500/20 px-5 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
          >
            Forge P[{prefixBuilt.length}] = {prefixBuilt[prefixBuilt.length - 1]} + {arr[prefixBuilt.length - 1]}
          </button>
        )}

        {config.mode === 'binary-search' && (
          <>
            <button
              disabled={solved}
              onClick={() => handleBinarySearch('probe')}
              className="rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40 cursor-pointer"
            >
              Probe mid ({currentMid})
            </button>
            <button
              disabled={solved || midRevealed === null}
              onClick={() => handleBinarySearch('left')}
              className="rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
            >
              ← Keep Left Half (hi = mid - 1)
            </button>
            <button
              disabled={solved || midRevealed === null}
              onClick={() => handleBinarySearch('right')}
              className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40 cursor-pointer"
            >
              Keep Right Half (lo = mid + 1) →
            </button>
          </>
        )}

        {config.mode === 'greedy-jump' && (
          <button
            disabled={solved}
            onClick={handleGreedyStep}
            className="rounded-xl border border-amber-400/60 bg-amber-500/20 px-5 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/30 disabled:opacity-40 cursor-pointer"
          >
            Expand Frontier at Index {idx} (jump={arr[idx]})
          </button>
        )}

        {config.mode === 'bit-xor' && (
          <button
            disabled={solved}
            onClick={handleXorStep}
            className="rounded-xl border border-violet-400/60 bg-violet-500/20 px-5 py-2.5 text-sm font-semibold text-violet-200 hover:bg-violet-500/30 disabled:opacity-40 cursor-pointer"
          >
            XOR Accumulator ^= arr[{idx}] ({arr[idx]})
          </button>
        )}
      </div>

      {/* Feedback Banner */}
      <div
        className={`rounded-xl border px-4 py-3 text-sm ${
          solved
            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
            : 'border-slate-700/80 bg-slate-900/70 text-slate-300'
        }`}
      >
        <div className="font-medium">{feedback}</div>
        <div className="mt-1 text-xs text-slate-400">Invariant: {config.invariantHint}</div>
      </div>
    </div>
  );
};

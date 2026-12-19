import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownToLine, ArrowUpFromLine, RotateCcw } from 'lucide-react';
import { ContainerTrayConfig } from '../types/game';
import { sfx } from '../lib/audio';

interface Props {
  config: ContainerTrayConfig;
  soundEnabled: boolean;
  onComplete: () => void;
}

export const ContainerTrayEngine: React.FC<Props> = ({ config, soundEnabled, onComplete }) => {
  const stream = config.stream;
  const k = config.k || 3;

  const [cursor, setCursor] = useState(0);
  const [stack, setStack] = useState<{ idx: number; val: number }[]>([]);
  const [answers, setAnswers] = useState<number[]>(() => new Array(stream.length).fill(0));
  const [heap, setHeap] = useState<number[]>([]);
  const [feedback, setFeedback] = useState(config.objective);
  const [solved, setSolved] = useState(false);

  const reset = () => {
    setCursor(0);
    setStack([]);
    setAnswers(new Array(stream.length).fill(0));
    setHeap([]);
    setFeedback(config.objective);
    setSolved(false);
  };

  useEffect(() => {
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  // Monotonic Stack actions
  const handleStackPop = () => {
    if (solved || cursor >= stream.length) return;
    if (stack.length === 0) {
      sfx.error(soundEnabled);
      setFeedback('Stack is empty—nothing to pop! Push the current element instead.');
      return;
    }
    const top = stack[stack.length - 1];
    const curVal = stream[cursor];
    if (curVal <= top.val) {
      sfx.error(soundEnabled);
      setFeedback(`Current ${curVal} is NOT warmer than stack top ${top.val}. Maintain decreasing order by Pushing!`);
      return;
    }
    sfx.step(soundEnabled);
    const nextStack = stack.slice(0, -1);
    const nextAns = [...answers];
    nextAns[top.idx] = cursor - top.idx;
    setStack(nextStack);
    setAnswers(nextAns);
    setFeedback(`Popped idx ${top.idx} (${top.val})! Resolved wait = ${cursor - top.idx} days.`);
  };

  const handleStackPush = () => {
    if (solved || cursor >= stream.length) return;
    const curVal = stream[cursor];
    if (stack.length > 0 && curVal > stack[stack.length - 1].val) {
      sfx.error(soundEnabled);
      setFeedback(`Wait! ${curVal} > stack top ${stack[stack.length - 1].val}. Pop the smaller top first to preserve monotonic decreasing order!`);
      return;
    }
    sfx.step(soundEnabled);
    const nextStack = [...stack, { idx: cursor, val: curVal }];
    setStack(nextStack);
    if (cursor === stream.length - 1) {
      setCursor(cursor + 1);
      setSolved(true);
      sfx.victory(soundEnabled);
      setFeedback('Monotonic Stack complete! Every item was pushed & popped at most once -> O(N) total!');
      onComplete();
    } else {
      setCursor(cursor + 1);
      setFeedback(`Pushed [${cursor}: ${curVal}]. Inspecting next element [${cursor + 1}: ${stream[cursor + 1]}].`);
    }
  };

  // Min-Heap of size K actions
  const handleHeapPush = () => {
    if (solved || cursor >= stream.length) return;
    if (heap.length > k) {
      sfx.error(soundEnabled);
      setFeedback(`Heap size is ${heap.length} > K (${k})! Evict the Min root first.`);
      return;
    }
    sfx.step(soundEnabled);
    const val = stream[cursor];
    const nextHeap = [...heap, val].sort((a, b) => a - b);
    setHeap(nextHeap);
    const nextCursor = cursor + 1;
    setCursor(nextCursor);
    if (nextHeap.length > k) {
      setFeedback(`Pushed ${val}. Heap now has ${nextHeap.length} > K=${k} items—Evict Min (${nextHeap[0]})!`);
    } else if (nextCursor >= stream.length) {
      setSolved(true);
      sfx.victory(soundEnabled);
      setFeedback(`Min-Heap invariant complete! The ${k}th largest element sits at heap[0] = ${nextHeap[0]}.`);
      onComplete();
    } else {
      setFeedback(`Pushed ${val} into Min-Heap (size ${nextHeap.length}/${k}).`);
    }
  };

  const handleHeapEvict = () => {
    if (solved) return;
    if (heap.length <= k) {
      sfx.error(soundEnabled);
      setFeedback(`Heap size (${heap.length}) is <= K (${k}). Only evict when size exceeds K!`);
      return;
    }
    sfx.step(soundEnabled);
    const evicted = heap[0];
    const nextHeap = heap.slice(1);
    setHeap(nextHeap);
    if (cursor >= stream.length && nextHeap.length === k) {
      setSolved(true);
      sfx.victory(soundEnabled);
      setFeedback(`Evicted ${evicted}! The ${k}th largest element is locked at Min-Heap root: ${nextHeap[0]} (O(N log K)).`);
      onComplete();
    } else {
      setFeedback(`Evicted smallest element (${evicted}). Min-Heap root is now ${nextHeap[0]}.`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/20 bg-slate-950/70 px-4 py-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Interactive Visual Lab — Container Tray ({config.mode === 'monotonic-next-greater' ? 'Monotonic Stack' : `Size-${k} Min-Heap`})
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

      {/* Incoming Stream */}
      <div className="rounded-2xl border border-cyan-500/20 bg-[#080d18] p-5 space-y-5">
        <div>
          <div className="mb-2 text-xs uppercase tracking-wider text-slate-400">Input Stream</div>
          <div className="flex flex-wrap gap-2">
            {stream.map((v, i) => (
              <div
                key={i}
                className={`flex h-14 w-14 flex-col items-center justify-center rounded-xl border font-mono-code transition ${
                  i === cursor
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200 arcane-glow-amber scale-105'
                    : i < cursor
                      ? 'border-slate-800 bg-slate-950/50 text-slate-500'
                      : 'border-slate-700 bg-slate-900 text-slate-200'
                }`}
              >
                <span className="text-[10px] text-slate-500">[{i}]</span>
                <span className="font-bold">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Container Display */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-cyan-500/25 bg-slate-950/80 p-4">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              {config.mode === 'monotonic-next-greater' ? 'Decreasing Stack (Top on Right)' : `Min-Heap Tray (Root = Smallest, Cap K=${k})`}
            </div>
            <div className="flex min-h-[60px] flex-wrap items-center gap-2 font-mono-code">
              {config.mode === 'monotonic-next-greater' ? (
                stack.length === 0 ? (
                  <span className="text-xs text-slate-500">[ empty stack ]</span>
                ) : (
                  stack.map((item, idx) => (
                    <motion.div
                      key={`${item.idx}-${item.val}`}
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`rounded-lg border px-3 py-2 text-sm ${
                        idx === stack.length - 1
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400">#{item.idx} </span>
                      <strong>{item.val}</strong>
                    </motion.div>
                  ))
                )
              ) : heap.length === 0 ? (
                <span className="text-xs text-slate-500">[ empty min-heap ]</span>
              ) : (
                heap.map((v, i) => (
                  <motion.div
                    key={`${i}-${v}`}
                    layout
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      i === 0
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-slate-700 bg-slate-900 text-slate-200'
                    }`}
                  >
                    {i === 0 && <span className="mr-1 text-[10px] text-emerald-400">MIN</span>}
                    <strong>{v}</strong>
                  </motion.div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-amber-400">
              {config.mode === 'monotonic-next-greater' ? 'Resolved Wait Days Array' : 'Top-K Invariant Readout'}
            </div>
            {config.mode === 'monotonic-next-greater' ? (
              <div className="flex flex-wrap gap-2 font-mono-code">
                {answers.map((a, i) => (
                  <div
                    key={i}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                      a > 0
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                        : 'border-slate-800 bg-slate-900 text-slate-500'
                    }`}
                  >
                    [{i}]: {a}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1 font-mono-code text-xs text-slate-300">
                <div>Heap Size: <strong className={heap.length > k ? 'text-rose-400' : 'text-emerald-300'}>{heap.length}</strong> / {k}</div>
                <div>Current {k}th Largest Candidate: <strong className="text-amber-300">{heap.length >= k ? heap[0] : '—'}</strong></div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap justify-center gap-3">
        {config.mode === 'monotonic-next-greater' ? (
          <>
            <button
              disabled={solved}
              onClick={handleStackPop}
              className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/30 disabled:opacity-40 cursor-pointer"
            >
              <ArrowUpFromLine className="h-4 w-4" /> Pop Smaller Top &amp; Resolve
            </button>
            <button
              disabled={solved}
              onClick={handleStackPush}
              className="flex items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-40 cursor-pointer"
            >
              <ArrowDownToLine className="h-4 w-4" /> Push Current ({cursor < stream.length ? stream[cursor] : 'Done'})
            </button>
          </>
        ) : (
          <>
            <button
              disabled={solved || cursor >= stream.length}
              onClick={handleHeapPush}
              className="flex items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-40 cursor-pointer"
            >
              <ArrowDownToLine className="h-4 w-4" /> Push Next ({cursor < stream.length ? stream[cursor] : 'Done'})
            </button>
            <button
              disabled={solved}
              onClick={handleHeapEvict}
              className="flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/20 px-4 py-2.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-40 cursor-pointer"
            >
              <ArrowUpFromLine className="h-4 w-4" /> Evict Min Root ({heap[0] ?? '—'})
            </button>
          </>
        )}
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

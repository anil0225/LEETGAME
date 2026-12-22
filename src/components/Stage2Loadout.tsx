import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CloudFog, Compass, ShieldAlert, Sparkles } from 'lucide-react';
import { DiagnosisScenario } from '../types/game';
import { sfx } from '../lib/audio';
import { InlineMarkdown } from './InlineMarkdown';

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffle(items: string[], seedKey: string, avoidFirst?: string): string[] {
  const arr = [...items];
  if (arr.length <= 1) return arr;
  let state = hashString(seedKey) || 1;
  const nextRand = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // If requested, prevent the correct answer from always landing in slot #1
  if (avoidFirst && arr[0] === avoidFirst && arr.length > 1) {
    const swapIdx = 1 + (hashString(seedKey + ':swap') % (arr.length - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }
  return arr;
}

interface Props {
  scenarios: DiagnosisScenario[];
  isFogGauntlet?: boolean;
  soundEnabled: boolean;
  onComplete: () => void;
}

export const Stage2Loadout: React.FC<Props> = ({
  scenarios,
  isFogGauntlet,
  soundEnabled,
  onComplete,
}) => {
  const [index, setIndex] = useState(0);
  const [pattern, setPattern] = useState<string>('');
  const [invariant, setInvariant] = useState<string>('');
  const [complexity, setComplexity] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [wrongMsg, setWrongMsg] = useState<string>('');
  const [clearedIds, setClearedIds] = useState<string[]>([]);

  useEffect(() => {
    setIndex(0);
    setPattern('');
    setInvariant('');
    setComplexity('');
    setStatus('idle');
    setWrongMsg('');
    setClearedIds([]);
  }, [scenarios]);

  const current = scenarios[index];

  const shuffled = useMemo(() => {
    if (!current) {
      return { patterns: [] as string[], invariants: [] as string[], complexities: [] as string[] };
    }
    // Deterministically shuffle each column; prevent all 3 columns from simultaneously placing the answer at slot #0
    const patterns = deterministicShuffle(current.patternOptions, `${current.id}:pattern`);
    const invariants = deterministicShuffle(
      current.invariantOptions,
      `${current.id}:invariant`,
      patterns[0] === current.correctPattern ? current.correctInvariant : undefined
    );
    const complexities = deterministicShuffle(
      current.complexityOptions,
      `${current.id}:complexity`,
      patterns[0] === current.correctPattern || invariants[0] === current.correctInvariant
        ? current.correctComplexity
        : undefined
    );
    return { patterns, invariants, complexities };
  }, [current]);

  if (!current) return null;

  const handleEngage = () => {
    if (!pattern || !invariant || !complexity) {
      sfx.error(soundEnabled);
      setStatus('wrong');
      setWrongMsg('Select all 3 Tactical Loadout slots (Pattern, Invariant, Target Complexity) before engaging.');
      return;
    }

    const errors: string[] = [];
    if (pattern !== current.correctPattern) errors.push('Primary Pattern');
    if (invariant !== current.correctInvariant) errors.push('Core Invariant');
    if (complexity !== current.correctComplexity) errors.push('Target Complexity');

    if (errors.length > 0) {
      sfx.error(soundEnabled);
      setStatus('wrong');
      setWrongMsg(`Mismatch in: ${errors.join(', ')}. Re-read the constraints carefully and adjust your loadout!`);
      return;
    }

    sfx.shieldBreak(soundEnabled);
    setStatus('correct');
    setWrongMsg('');
    const nextCleared = Array.from(new Set([...clearedIds, current.id]));
    setClearedIds(nextCleared);
  };

  const handleNext = () => {
    if (index + 1 < scenarios.length) {
      setIndex(index + 1);
      setPattern('');
      setInvariant('');
      setComplexity('');
      setStatus('idle');
      setWrongMsg('');
    } else {
      sfx.victory(soundEnabled);
      onComplete();
    }
  };

  return (
    <div className="space-y-5">
      {isFogGauntlet && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <CloudFog className="h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <strong>FOG OF WAR ACTIVE — Pattern Grimoire Sealed:</strong> No chapter hints! Decode the pattern purely from constraints &amp; problem structure.
          </div>
        </div>
      )}

      {/* Progress Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-400">
          <Compass className="h-4 w-4" />
          Stage 2 — Tactical Loadout ({index + 1} / {scenarios.length})
        </div>
        <div className="flex gap-1.5">
          {scenarios.map((sc, i) => (
            <span
              key={sc.id}
              className={`h-2.5 w-8 rounded-full transition ${
                clearedIds.includes(sc.id)
                  ? 'bg-emerald-400'
                  : i === index
                    ? 'bg-amber-400'
                    : 'bg-slate-800'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Problem Brief Card */}
      <div className="arcane-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-100">{current.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              <InlineMarkdown text={current.problemSummary} />
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {current.constraints.map((c, idx) => (
            <span
              key={idx}
              className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 font-mono-code text-xs text-cyan-200"
            >
              {c}
            </span>
          ))}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 font-mono-code text-xs text-amber-200">
          Example: {current.example}
        </div>
      </div>

      {/* 3 Loadout Slots */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Slot 1: Pattern */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-cyan-400">1. Primary Pattern</div>
          {shuffled.patterns.map((opt) => (
            <button
              key={opt}
              disabled={status === 'correct'}
              onClick={() => {
                setPattern(opt);
                setStatus('idle');
              }}
              className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition cursor-pointer ${
                pattern === opt
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                  : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
              }`}
            >
              <InlineMarkdown text={opt} />
            </button>
          ))}
        </div>

        {/* Slot 2: Core Invariant */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-400">2. Core Invariant</div>
          {shuffled.invariants.map((opt) => (
            <button
              key={opt}
              disabled={status === 'correct'}
              onClick={() => {
                setInvariant(opt);
                setStatus('idle');
              }}
              className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs font-medium leading-relaxed transition cursor-pointer ${
                invariant === opt
                  ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                  : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
              }`}
            >
              <InlineMarkdown text={opt} />
            </button>
          ))}
        </div>

        {/* Slot 3: Complexity */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">3. Target Complexity</div>
          {shuffled.complexities.map((opt) => (
            <button
              key={opt}
              disabled={status === 'correct'}
              onClick={() => {
                setComplexity(opt);
                setStatus('idle');
              }}
              className={`w-full rounded-xl border px-3 py-2.5 text-left font-mono-code text-xs transition cursor-pointer ${
                complexity === opt
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                  : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Action / Feedback */}
      {status === 'wrong' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{wrongMsg}</span>
        </div>
      )}

      {status === 'correct' && (
        <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-200">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" /> Loadout Verified — Signal Decoded!
          </div>
          <p className="text-sm text-slate-200">
            <InlineMarkdown text={current.signalBreakdown} />
          </p>
        </div>
      )}

      <div className="flex justify-end">
        {status !== 'correct' ? (
          <button
            onClick={handleEngage}
            className="flex items-center gap-2 rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-500/25 to-cyan-500/25 px-6 py-2.5 text-sm font-bold text-slate-100 hover:brightness-110 transition cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-amber-300" /> Lock Loadout &amp; Verify
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="rounded-xl border border-emerald-400/60 bg-emerald-500/25 px-6 py-2.5 text-sm font-bold text-emerald-100 hover:bg-emerald-500/35 transition cursor-pointer"
          >
            {index + 1 < scenarios.length ? 'Next Scout Scenario →' : 'Proceed to Stage 3: Boss Battle →'}
          </button>
        )}
      </div>
    </div>
  );
};

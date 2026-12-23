import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Code2,
  Lock,
  Play,
  RotateCcw,
  Share2,
  Shield,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react';
import { BossEncounter, BossRunResult, InterviewRecord } from '../types/game';
import { ALL_BOSS_ENTRIES, LANGUAGE_NUANCES, SYNTAX_CARDS } from '../content/curriculum';
import { useGameStore } from '../store/gameStore';
import { runBossCode } from '../runners/codeRunner';
import { CodeEditor } from './CodeEditor';
import { InlineMarkdown } from './InlineMarkdown';
import {
  buildLinkedInShareUrl,
  buildXShareUrl,
  formatMockInterviewShareText,
} from '../lib/shareCards';
import { sfx } from '../lib/audio';

type TrackId = 'warmup' | 'standard' | 'senior';

interface TrackConfig {
  id: TrackId;
  name: string;
  minutes: number;
  desc: string;
  difficulties: [('Easy' | 'Medium'), ('Medium' | 'Hard')];
}

const TRACKS: TrackConfig[] = [
  { id: 'warmup', name: 'Warmup Screen', minutes: 20, desc: '1 Easy + 1 Medium • Build interview tempo', difficulties: ['Easy', 'Medium'] },
  { id: 'standard', name: 'SWE Standard Loop', minutes: 35, desc: '2 Unlabeled Mediums • Classic FAANG phone/onsite bar', difficulties: ['Medium', 'Medium'] },
  { id: 'senior', name: 'Senior Bar', minutes: 45, desc: '1 Medium + 1 Hard • Edge-case & Big-O endurance', difficulties: ['Medium', 'Hard'] },
];

const PITCH_COMPLEXITIES = ['O(log N)', 'O(N)', 'O(N log N)', 'O(V + E)', 'O(M · N)', 'O(N²)', 'Exponential'];

function drawInterviewProblems(track: TrackConfig): BossEncounter[] {
  const pickOne = (diff: string, excludeIds: Set<string>): BossEncounter => {
    const pool = ALL_BOSS_ENTRIES.filter(
      (e) => e.boss.difficulty === diff && !excludeIds.has(e.boss.id)
    );
    const fallback = ALL_BOSS_ENTRIES.filter((e) => !excludeIds.has(e.boss.id));
    const list = pool.length > 0 ? pool : fallback;
    const chosen = list[Math.floor(Math.random() * list.length)].boss;
    excludeIds.add(chosen.id);
    return chosen;
  };
  const used = new Set<string>();
  return [pickOne(track.difficulties[0], used), pickOne(track.difficulties[1], used)];
}

export const InterviewCrucibleView: React.FC = () => {
  const {
    preferredLanguage,
    setLanguage,
    soundEnabled,
    interviewHistory = [],
    recordInterviewSession,
  } = useGameStore();

  const [phase, setPhase] = useState<'lobby' | 'active' | 'scorecard'>('lobby');
  const [selectedTrack, setSelectedTrack] = useState<TrackConfig>(TRACKS[1]);
  const [strictMode, setStrictMode] = useState(false);

  const [problems, setProblems] = useState<BossEncounter[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [codes, setCodes] = useState<string[]>(['', '']);
  const [pitches, setPitches] = useState<string[]>(['', '']);
  const [results, setResults] = useState<(BossRunResult | null)[]>([null, null]);
  const [showSyntax, setShowSyntax] = useState(false);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAtSec, setStartedAtSec] = useState(0);
  const [copiedVerdict, setCopiedVerdict] = useState(false);
  const [latestRecord, setLatestRecord] = useState<{ record: InterviewRecord; xpEarned: number } | null>(null);

  const startInterview = (track: TrackConfig) => {
    sfx.laserCast(soundEnabled);
    const drawn = drawInterviewProblems(track);
    setSelectedTrack(track);
    setProblems(drawn);
    setActiveIdx(0);
    setCodes(drawn.map((b) => b.starterCode[preferredLanguage]));
    setPitches(['', '']);
    setResults([null, null]);
    setShowSyntax(false);
    setSecondsLeft(track.minutes * 60);
    setStartedAtSec(track.minutes * 60);
    setLatestRecord(null);
    setPhase('active');
  };

  useEffect(() => {
    if (phase !== 'active') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const finishInterview = () => {
    const solvedCount = results.filter((r) => r?.allPassed).length;
    let score = 0;
    results.forEach((r, idx) => {
      if (r?.shields[0].passed) score += 18;
      if (r?.shields[1].passed) score += 14;
      if (r?.shields[2].passed) score += 13;
      if (pitches[idx]) score += 5;
    });
    const elapsed = Math.max(1, startedAtSec - secondsLeft);
    const verdict: InterviewRecord['verdict'] =
      score >= 88
        ? 'Strong Hire'
        : score >= 68
          ? 'Hire'
          : score >= 45
            ? 'Lean Hire'
            : 'Needs Practice';

    const record: InterviewRecord = {
      id: `iv-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      track: selectedTrack.id,
      verdict,
      score,
      solvedCount,
      totalProblems: problems.length,
      durationSec: elapsed,
      strictMode,
    };
    const { xpEarned } = recordInterviewSession(record);
    setLatestRecord({ record, xpEarned });
    setPhase('scorecard');
    sfx.victory(soundEnabled);
  };

  useEffect(() => {
    if (phase === 'active' && secondsLeft === 0 && problems.length > 0) {
      finishInterview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, secondsLeft]);

  const handleRunCurrent = async () => {
    if (running || !problems[activeIdx]) return;
    setRunning(true);
    sfx.laserCast(soundEnabled);
    const res = await runBossCode(
      problems[activeIdx],
      preferredLanguage,
      codes[activeIdx],
      LANGUAGE_NUANCES
    );
    const nextRes = [...results];
    nextRes[activeIdx] = res;
    setResults(nextRes);
    setRunning(false);
    if (res.allPassed) sfx.victory(soundEnabled);
    else if (res.shields.some((s) => s.passed)) sfx.shieldBreak(soundEnabled);
    else sfx.error(soundEnabled);
  };

  const formatClock = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (phase === 'lobby') {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        <div className="arcane-panel rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-violet-200">
                <Timer className="h-3.5 w-3.5" /> Timed Blind Mock Interview Crucible
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
                Prove True Unlabeled Interview Readiness
              </h1>
              <p className="text-sm text-slate-300">
                Draws <strong>2 random unlabeled bosses</strong> from our {ALL_BOSS_ENTRIES.length}-problem vault with Pattern Grimoire &amp; Oracle Hints sealed. Pitch your target Big-O, code against all 3 Shields under the clock, and earn a Hiring Verdict.
              </p>
            </div>

            <label className="flex items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={strictMode}
                onChange={(e) => setStrictMode(e.target.checked)}
                className="accent-rose-500"
              />
              <div>
                <div className="font-bold text-slate-100">Strict Whiteboard Mode</div>
                <div className="text-[11px] text-slate-400">Also seals the Syntax Helper drawer</div>
              </div>
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-3 pt-2">
            {TRACKS.map((tr) => (
              <div
                key={tr.id}
                className="flex flex-col justify-between rounded-2xl border border-violet-500/30 bg-slate-950/80 p-5 space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-bold text-slate-100">{tr.name}</span>
                    <span className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono-code text-xs font-bold text-amber-200">
                      {tr.minutes}m
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{tr.desc}</p>
                </div>
                <button
                  onClick={() => startInterview(tr)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/60 bg-violet-500/20 px-4 py-2.5 text-xs font-bold text-violet-100 hover:bg-violet-500/30 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> Launch {tr.name}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Past Mock Interview Scorecards */}
        {interviewHistory.length > 0 && (
          <div className="arcane-panel rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-100">Recent Interview Verdicts</h2>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {interviewHistory.slice(0, 6).map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-100 capitalize">{rec.track} Loop ({rec.date})</div>
                    <div className="text-[11px] text-slate-400 font-mono-code">
                      {rec.solvedCount}/{rec.totalProblems} Solved • {Math.round(rec.durationSec / 60)}m • {rec.strictMode ? 'Strict' : 'Realistic'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`font-bold ${
                        rec.verdict === 'Strong Hire'
                          ? 'text-emerald-300'
                          : rec.verdict === 'Hire'
                            ? 'text-cyan-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {rec.verdict}
                    </div>
                    <div className="font-mono-code text-[11px] text-slate-400">{rec.score}/100</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (phase === 'scorecard' && latestRecord) {
    const { record, xpEarned } = latestRecord;
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 space-y-5">
        <div className="arcane-panel rounded-2xl p-6 text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-4 py-1 text-xs font-bold text-emerald-200">
            <Trophy className="h-4 w-4 text-amber-400" /> MOCK INTERVIEW SCORECARD
          </div>
          <h1 className="font-display text-3xl font-bold text-white">{record.verdict}</h1>
          <div className="flex flex-wrap justify-center gap-4 font-mono-code text-sm">
            <span className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-cyan-200">
              Score: <strong>{record.score}/100</strong>
            </span>
            <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-emerald-200">
              Solved: <strong>{record.solvedCount}/{record.totalProblems}</strong>
            </span>
            <span className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-amber-200">
              +{xpEarned} XP Earned
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2 text-left pt-2">
            {problems.map((p, i) => {
              const r = results[i];
              return (
                <div key={p.id} className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-100">Q{i + 1}: {p.problemTitle}</span>
                    <span className={r?.allPassed ? 'text-emerald-300' : 'text-rose-300'}>
                      {r?.allPassed ? 'PASSED ALL 3 SHIELDS' : 'INCOMPLETE'}
                    </span>
                  </div>
                  <div className="text-slate-400">
                    Optimal Target: <code className="text-cyan-300">{p.expectedComplexity.time}</code> • Your Pitch:{' '}
                    <code className="text-amber-300">{pitches[i] || 'None'}</code>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {(() => {
              const shareText = formatMockInterviewShareText({
                verdict: record.verdict,
                score: record.score,
                solvedCount: record.solvedCount,
                totalProblems: record.totalProblems,
                track: record.track,
                strictMode: record.strictMode,
              });
              return (
                <>
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(shareText);
                        sfx.victory(soundEnabled);
                        setCopiedVerdict(true);
                        window.setTimeout(() => setCopiedVerdict(false), 2200);
                      } catch {
                        // Ignore clipboard failure
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-amber-100 hover:bg-amber-500/30 cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    {copiedVerdict ? 'Verdict Copied!' : 'Copy Verdict Card'}
                  </button>
                  <a
                    href={buildXShareUrl(shareText)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-cyan-100 hover:bg-cyan-500/25"
                  >
                    Share on X
                  </a>
                  <a
                    href={buildLinkedInShareUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/40"
                  >
                    LinkedIn
                  </a>
                </>
              );
            })()}
            <button
              onClick={() => setPhase('lobby')}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/60 bg-cyan-500/20 px-5 py-2.5 text-xs font-bold text-cyan-100 hover:bg-cyan-500/30 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" /> Back to Interview Lobby
            </button>
          </div>
        </div>
      </div>
    );
  }

  const curProblem = problems[activeIdx];
  const curResult = results[activeIdx];

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 space-y-4">
      {/* Live Interview Top Strip */}
      <div className="arcane-panel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {problems.map((p, idx) => (
            <button
              key={p.id}
              onClick={() => setActiveIdx(idx)}
              className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                idx === activeIdx
                  ? 'border-violet-400 bg-violet-500/25 text-violet-100'
                  : results[idx]?.allPassed
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-800 bg-slate-950 text-slate-400'
              }`}
            >
              {results[idx]?.allPassed && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
              Problem {idx + 1} ({p.difficulty})
            </button>
          ))}
          <span className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-200">
            <Lock className="h-3 w-3" /> Grimoire &amp; Hints Sealed
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono-code text-sm font-bold ${
              secondsLeft <= 180
                ? 'border-rose-400 bg-rose-500/20 text-rose-200 animate-pulse'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
            }`}
          >
            <Clock className="h-4 w-4" /> {formatClock(secondsLeft)}
          </div>
          <button
            onClick={finishInterview}
            className="rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-500/30 cursor-pointer"
          >
            Finish &amp; Grade Interview
          </button>
        </div>
      </div>

      {/* Main Interview Split */}
      {curProblem && (
        <div className="grid gap-4 lg:grid-cols-[420px_1fr]">
          <div className="arcane-panel rounded-2xl p-4 space-y-4 lg:max-h-[660px] lg:overflow-y-auto">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-violet-400">
                Unlabeled Problem {activeIdx + 1}
              </span>
              <h2 className="text-lg font-bold text-slate-100">{curProblem.problemTitle}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                <InlineMarkdown text={curProblem.statement} />
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {curProblem.constraints.map((c, i) => (
                <span key={i} className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-mono-code text-[11px] text-slate-200">
                  {c}
                </span>
              ))}
            </div>

            <div className="space-y-2">
              {curProblem.examples.map((ex, i) => (
                <div key={i} className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 font-mono-code text-xs space-y-1">
                  <div className="text-slate-300">Input: {ex.input}</div>
                  <div className="text-emerald-300">Output: {ex.output}</div>
                </div>
              ))}
            </div>

            {/* Complexity Pitch Selector */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" /> Pitch Your Target Time Complexity (+5 pts)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PITCH_COMPLEXITIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      const next = [...pitches];
                      next[activeIdx] = c;
                      setPitches(next);
                    }}
                    className={`rounded-lg border px-2 py-1 font-mono-code text-[11px] cursor-pointer ${
                      pitches[activeIdx] === c
                        ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                        : 'border-slate-800 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {!strictMode && (
              <div>
                <button
                  onClick={() => setShowSyntax((v) => !v)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:underline cursor-pointer"
                >
                  <Code2 className="h-3.5 w-3.5" /> {showSyntax ? 'Hide' : 'Show'} Realistic Syntax Reference
                </button>
                {showSyntax && (
                  <div className="mt-2 space-y-2">
                    {SYNTAX_CARDS.slice(0, 6).map((sc) => (
                      <div key={sc.id} className="rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono-code text-[10px]">
                        <div className="font-bold text-slate-200">{sc.title}</div>
                        <pre className="text-cyan-200 overflow-x-auto mt-1">{sc[preferredLanguage].code}</pre>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/85 px-3 py-2">
              <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 font-mono-code text-xs">
                {(['python', 'javascript'] as const).map((l) => (
                  <button
                    key={l}
                    onClick={() => {
                      setLanguage(l);
                      const nextCodes = [...codes];
                      nextCodes[activeIdx] = curProblem.starterCode[l];
                      setCodes(nextCodes);
                    }}
                    className={`rounded-md px-2.5 py-1 font-semibold capitalize cursor-pointer ${
                      preferredLanguage === l ? 'bg-cyan-500/25 text-cyan-200' : 'text-slate-400'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <button
                disabled={running}
                onClick={handleRunCurrent}
                className="flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-cyan-500/25 px-5 py-2 text-xs font-bold text-white hover:bg-cyan-500/35 disabled:opacity-50 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" /> {running ? 'Evaluating...' : 'Test & Submit Solution'}
              </button>
            </div>

            <div className="h-[280px] sm:h-[370px]">
              <CodeEditor
                value={codes[activeIdx] || ''}
                language={preferredLanguage}
                onChange={(val) => {
                  const next = [...codes];
                  next[activeIdx] = val;
                  setCodes(next);
                }}
                onRunShortcut={handleRunCurrent}
              />
            </div>

            {curResult && (
              <div className="arcane-panel rounded-2xl p-4 space-y-2">
                {curResult.fatalError ? (
                  <div className="text-xs font-mono-code text-rose-300">{curResult.fatalError}</div>
                ) : (
                  <div className="grid gap-2.5 md:grid-cols-3">
                    {curResult.shields.map((sh) => (
                      <div
                        key={sh.shield}
                        className={`rounded-xl border p-2.5 text-xs ${
                          sh.passed
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                            : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          <Shield className="h-3.5 w-3.5" /> Shield {sh.shield}: {sh.passed ? 'PASS' : 'FAIL'} ({sh.totalMs}ms)
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  CloudFog,
  Code2,
  Eye,
  Lightbulb,
  Play,
  RotateCcw,
  Shield,
  ShieldCheck,
  ShieldX,
  Sparkles,
  Star,
  Swords,
  Terminal,
  Trophy,
} from 'lucide-react';
import { BossRunResult, Language, WorldDefinition } from '../types/game';
import { LANGUAGE_NUANCES, SYNTAX_CARDS } from '../content/curriculum';
import { useGameStore } from '../store/gameStore';
import { runBossCode } from '../runners/codeRunner';
import { CodeEditor } from './CodeEditor';
import { Boss3DStage } from './three/Boss3DStage';
import { sfx } from '../lib/audio';

interface Props {
  world: WorldDefinition;
  usedBossSkip?: boolean;
  onVictoryBackToMap: () => void;
  onOpenCodex: () => void;
}

type LeftTab = 'briefing' | 'oracle' | 'syntax';

export const BossArena: React.FC<Props> = ({
  world,
  usedBossSkip,
  onVictoryBackToMap,
  onOpenCodex,
}) => {
  const boss = world.boss;
  const {
    preferredLanguage,
    setLanguage,
    soundEnabled,
    worldProgress,
    savedCode,
    saveDraftCode,
    recordHintUsed,
    markStage3Victory,
    discoverNuances,
  } = useGameStore();

  const lang: Language = preferredLanguage;
  const progress = worldProgress[world.id];

  const [leftTab, setLeftTab] = useState<LeftTab>('briefing');
  const [code, setCode] = useState<string>(
    () => savedCode[world.id]?.[lang] ?? boss.starterCode[lang]
  );
  const [running, setRunning] = useState(false);
  const [runStatus, setRunStatus] = useState<string>('');
  const [result, setResult] = useState<BossRunResult | null>(null);
  const [runCounter, setRunCounter] = useState(0);
  const [unlockedHintTier, setUnlockedHintTier] = useState<number>(progress?.highestHintUsed || 0);
  const [victoryInfo, setVictoryInfo] = useState<{
    starsEarned: number;
    xpEarned: number;
    newlyDiscovered: string[];
  } | null>(null);
  const [liveNuanceAlert, setLiveNuanceAlert] = useState<string[]>([]);

  // Switch editor code cleanly when world or language changes
  useEffect(() => {
    const draft = useGameStore.getState().savedCode[world.id]?.[lang];
    setCode(draft ?? boss.starterCode[lang]);
    setResult(null);
    setVictoryInfo(null);
    setLiveNuanceAlert([]);
  }, [world.id, lang, boss.starterCode]);

  const handleCodeChange = (next: string) => {
    setCode(next);
    saveDraftCode(world.id, lang, next);
  };

  const handleResetCode = () => {
    sfx.click(soundEnabled);
    handleCodeChange(boss.starterCode[lang]);
  };

  const handleInsertSyntax = (snippet: string) => {
    sfx.click(soundEnabled);
    const updated = `${code.trimEnd()}\n\n# --- Syntax Snippet ---\n${snippet}\n`;
    const jsUpdated = `${code.trimEnd()}\n\n// --- Syntax Snippet ---\n${snippet}\n`;
    handleCodeChange(lang === 'python' ? updated : jsUpdated);
  };

  const handleRevealHint = (tier: number) => {
    sfx.click(soundEnabled);
    const nextTier = Math.max(unlockedHintTier, tier);
    setUnlockedHintTier(nextTier);
    recordHintUsed(world.id, nextTier);
  };

  const handleRun = async () => {
    if (running) return;
    setRunning(true);
    setRunStatus('Initializing execution sandbox...');
    setVictoryInfo(null);
    sfx.laserCast(soundEnabled);

    const runRes = await runBossCode(boss, lang, code, LANGUAGE_NUANCES, (st) => setRunStatus(st));
    setResult(runRes);
    setRunCounter((c) => c + 1);
    setRunning(false);
    setRunStatus('');

    // Log any live-detected language pitfalls/nuances into the Cheat Codex!
    if (runRes.detectedNuanceIds.length > 0) {
      const newly = discoverNuances(runRes.detectedNuanceIds);
      setLiveNuanceAlert(runRes.detectedNuanceIds);
      if (newly.length > 0) sfx.nuance(soundEnabled);
    } else {
      setLiveNuanceAlert([]);
    }

    if (runRes.allPassed) {
      sfx.explosion(soundEnabled);
      sfx.victory(soundEnabled);
      const newlyFromWorld = discoverNuances(boss.worldNuanceIds);
      const outcome = markStage3Victory(world.id, {
        usedBossSkip,
        nuanceIds: [...boss.worldNuanceIds, ...runRes.detectedNuanceIds],
      });
      setVictoryInfo({
        starsEarned: outcome.starsEarned,
        xpEarned: outcome.xpEarned,
        newlyDiscovered: newlyFromWorld,
      });
    } else if (runRes.shields.some((s) => s.passed)) {
      sfx.shieldBreak(soundEnabled);
    } else {
      sfx.error(soundEnabled);
    }
  };

  const sortedSyntaxCards = useMemo(() => {
    const rel = new Set(boss.relevantSyntaxIds);
    return [...SYNTAX_CARDS].sort((a, b) => Number(rel.has(b.id)) - Number(rel.has(a.id)));
  }, [boss.relevantSyntaxIds]);

  const shieldsBroken = result ? result.shields.filter((s) => s.passed).length : 0;
  const bossHpPct = Math.round(((3 - shieldsBroken) / 3) * 100);

  return (
    <div className="space-y-4">
      {/* Live 3D Animated Boss Combat Arena */}
      <Boss3DStage world={world} running={running} result={result} runCounter={runCounter} />

      {/* Live Language Nuance Discovery Alert */}
      {liveNuanceAlert.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-3 text-sm text-amber-100"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <div className="font-bold text-amber-300">
                Language Nuance Caught &amp; Logged to Cheat Codex!
              </div>
              {liveNuanceAlert.map((nid) => {
                const n = LANGUAGE_NUANCES.find((x) => x.id === nid);
                if (!n) return null;
                return (
                  <div key={nid} className="mt-1 text-xs text-amber-100/90">
                    <strong>{n.title}:</strong> {n.explanation}
                  </div>
                );
              })}
            </div>
          </div>
          <button
            onClick={onOpenCodex}
            className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
          >
            View in Cheat Codex →
          </button>
        </motion.div>
      )}

      {/* Victory Celebration Banner */}
      {victoryInfo && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-2xl border border-emerald-400/60 bg-gradient-to-r from-emerald-500/20 via-cyan-500/15 to-amber-500/20 p-5 arcane-glow-emerald"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-display text-xl font-bold text-emerald-200">
                <Trophy className="h-6 w-6 text-amber-400" /> BOSS SLAIN — {world.name} Mastered!
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="flex items-center gap-1 text-amber-300 font-bold">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`h-4 w-4 ${s <= victoryInfo.starsEarned ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`}
                    />
                  ))}
                  ({victoryInfo.starsEarned}/3 Stars)
                </span>
                <span className="font-mono-code text-cyan-300">+{victoryInfo.xpEarned} XP</span>
                <span className="text-emerald-200">Pattern Grimoire Card Unlocked!</span>
              </div>
              {victoryInfo.newlyDiscovered.length > 0 && (
                <div className="text-xs text-amber-200">
                  +{victoryInfo.newlyDiscovered.length} new Language Nuance(s) automatically added to your Cheat Codex!
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={onOpenCodex}
                className="flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2 text-xs font-bold text-amber-100 hover:bg-amber-500/30 cursor-pointer"
              >
                <BookOpen className="h-4 w-4" /> Open Cheat Codex
              </button>
              <button
                onClick={onVictoryBackToMap}
                className="rounded-xl border border-emerald-400/60 bg-emerald-500/25 px-4 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-500/35 cursor-pointer"
              >
                Return to Skill Tree →
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Main Split Arena */}
      <div className="grid gap-4 lg:grid-cols-[440px_1fr]">
        {/* Left Tactical Panel: Briefing / Oracle Hints / Zero-Penalty Syntax Helper */}
        <div className="arcane-panel flex flex-col rounded-2xl overflow-hidden max-h-[700px]">
          <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/80 text-xs font-semibold">
            <button
              onClick={() => setLeftTab('briefing')}
              className={`flex items-center justify-center gap-1.5 py-3 transition cursor-pointer ${
                leftTab === 'briefing'
                  ? 'border-b-2 border-cyan-400 bg-cyan-500/10 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Swords className="h-3.5 w-3.5" /> Briefing
            </button>
            <button
              onClick={() => setLeftTab('oracle')}
              className={`flex items-center justify-center gap-1.5 py-3 transition cursor-pointer ${
                leftTab === 'oracle'
                  ? 'border-b-2 border-amber-400 bg-amber-500/10 text-amber-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" /> Oracle ({unlockedHintTier}/4)
            </button>
            <button
              onClick={() => setLeftTab('syntax')}
              className={`flex items-center justify-center gap-1.5 py-3 transition cursor-pointer ${
                leftTab === 'syntax'
                  ? 'border-b-2 border-emerald-400 bg-emerald-500/10 text-emerald-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" /> Syntax (0★)
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {leftTab === 'briefing' && (
              <>
                <div>
                  <h3 className="text-base font-bold text-slate-100">{boss.problemTitle}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{boss.statement}</p>
                </div>

                <div>
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Constraints
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {boss.constraints.map((c, i) => (
                      <span
                        key={i}
                        className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-mono-code text-[11px] text-slate-200"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Examples
                  </div>
                  {boss.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 font-mono-code text-xs space-y-1"
                    >
                      <div className="text-slate-300">
                        <span className="text-slate-500">Input: </span>
                        {ex.input}
                      </div>
                      <div className="text-emerald-300">
                        <span className="text-slate-500">Output: </span>
                        {ex.output}
                      </div>
                      {ex.explanation && (
                        <div className="font-sans text-[11px] text-slate-400 pt-1">
                          {ex.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs text-slate-300">
                  <strong className="text-emerald-300">Need {lang === 'python' ? 'Python' : 'JavaScript'} syntax help?</strong>{' '}
                  Open the <strong>Syntax (0★)</strong> tab anytime for loops, heaps, maps, and idioms with <strong>zero star penalty</strong>!
                </div>
              </>
            )}

            {leftTab === 'oracle' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <strong>Graduated Oracle Hints:</strong> No lockouts! 0 hints = 3★, Tiers 1–2 = 2★, Tiers 3–4 = 1★. Reveal only what you need.
                </div>

                {[
                  { tier: 1, title: 'Tier 1 — Pattern Signal Nudge', body: boss.oracleHints.tier1Signal },
                  { tier: 2, title: 'Tier 2 — Core Invariant & Edge Guard', body: boss.oracleHints.tier2Invariant },
                  {
                    tier: 3,
                    title: `Tier 3 — ${lang === 'python' ? 'Python' : 'JavaScript'} Skeleton`,
                    code: boss.oracleHints.tier3Skeleton[lang],
                  },
                  {
                    tier: 4,
                    title: 'Tier 4 — Full Walkthrough & Reference Solution',
                    body: boss.oracleHints.tier4Walkthrough,
                    code: boss.referenceSolution[lang],
                  },
                ].map((h) => {
                  const unlocked = unlockedHintTier >= h.tier;
                  return (
                    <div
                      key={h.tier}
                      className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-amber-300">{h.title}</span>
                        {!unlocked && (
                          <button
                            onClick={() => handleRevealHint(h.tier)}
                            className="flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                          >
                            <Eye className="h-3 w-3" /> Reveal
                          </button>
                        )}
                      </div>
                      {unlocked && (
                        <>
                          {h.body && <p className="text-xs leading-relaxed text-slate-300">{h.body}</p>}
                          {h.code && (
                            <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#060911] p-2.5 font-mono-code text-[11px] text-cyan-200">
                              {h.code.trim()}
                            </pre>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {leftTab === 'syntax' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <strong>Zero-Penalty Syntax Companion ({lang === 'python' ? 'Python 3' : 'JavaScript'}):</strong>{' '}
                  Forgetting a language API never lowers your stars. Highlighted cards are tailored for this Boss!
                </div>
                {sortedSyntaxCards.map((card) => {
                  const isRelevant = boss.relevantSyntaxIds.includes(card.id);
                  const entry = card[lang];
                  return (
                    <div
                      key={card.id}
                      className={`rounded-xl border p-3 space-y-2 ${
                        isRelevant
                          ? 'border-emerald-400/40 bg-emerald-500/5'
                          : 'border-slate-800 bg-slate-950/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-slate-100">{card.title}</span>
                          {isRelevant && (
                            <span className="ml-2 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                              Recommended
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => handleInsertSyntax(entry.code)}
                          className="rounded-md border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                        >
                          + Insert
                        </button>
                      </div>
                      <pre className="overflow-x-auto rounded-lg bg-[#060911] p-2 font-mono-code text-[11px] text-cyan-200">
                        {entry.code}
                      </pre>
                      <div className="text-[11px] text-slate-400">{entry.note}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Code Editor + Live 3-Shield Combat Console */}
        <div className="flex min-w-0 flex-col gap-3">
          {/* Editor Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/85 px-3 py-2">
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 font-mono-code text-xs">
                <button
                  onClick={() => setLanguage('python')}
                  className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                    lang === 'python'
                      ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Python 3 (WASM)
                </button>
                <button
                  onClick={() => setLanguage('javascript')}
                  className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                    lang === 'javascript'
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  JavaScript (Worker)
                </button>
              </div>
              <button
                onClick={handleResetCode}
                className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>

            <button
              disabled={running}
              onClick={handleRun}
              className="flex items-center gap-2 rounded-xl border border-cyan-400/60 bg-gradient-to-r from-cyan-500/30 to-emerald-500/30 px-5 py-2 text-xs font-bold text-white hover:brightness-110 disabled:opacity-50 arcane-glow-cyan cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {running ? runStatus || 'Running...' : 'Strike Boss (Cmd/Ctrl+Enter)'}
            </button>
          </div>

          {/* CodeMirror 6 Editor */}
          <div className="h-[360px]">
            <CodeEditor
              value={code}
              language={lang}
              onChange={handleCodeChange}
              onRunShortcut={handleRun}
            />
          </div>

          {/* Combat Telemetry & Test Results */}
          <div className="arcane-panel rounded-2xl p-4 space-y-3 min-h-[200px]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-400">
                <Terminal className="h-4 w-4" /> Combat Telemetry &amp; 3-Shield Report
              </div>
              {result && (
                <span
                  className={`rounded-md px-2 py-0.5 font-mono-code text-[11px] font-bold ${
                    result.allPassed
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {result.allPassed ? 'ALL 3 SHIELDS SHATTERED' : `${shieldsBroken}/3 SHIELDS BROKEN`}
                </span>
              )}
            </div>

            {!result && !running && (
              <div className="flex items-center gap-2 text-xs text-slate-400 py-4">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                Write <code className="text-cyan-300">{boss.functionName}</code> in {lang === 'python' ? 'Python' : 'JavaScript'} and click <strong>Strike Boss</strong> to test Correctness, Edge Cases, and Scale/Big-O!
              </div>
            )}

            {running && (
              <div className="py-6 text-center text-xs font-mono-code text-cyan-300 animate-pulse">
                {runStatus}
              </div>
            )}

            {result?.fatalError && (
              <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 p-3 font-mono-code text-xs text-rose-200">
                {result.fatalError}
              </div>
            )}

            {result && !result.fatalError && (
              <div className="grid gap-3 md:grid-cols-3">
                {result.shields.map((sh) => (
                  <div
                    key={sh.shield}
                    className={`rounded-xl border p-3 space-y-2 ${
                      sh.passed
                        ? 'border-emerald-500/40 bg-emerald-500/10'
                        : 'border-rose-500/35 bg-rose-500/5'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className={sh.passed ? 'text-emerald-300' : 'text-rose-300'}>
                        Shield {sh.shield}: {sh.label}
                      </span>
                      <span className="font-mono-code text-[10px] text-slate-400">{sh.totalMs}ms</span>
                    </div>
                    <div className="space-y-1.5">
                      {sh.cases.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-lg bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-mono-code"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className={c.passed ? 'text-emerald-300' : 'text-rose-300'}>
                              {c.passed ? '✓' : '✗'} {c.name}
                            </span>
                            <span className="text-[10px] text-slate-500">{c.durationMs}ms</span>
                          </div>
                          {!c.passed && c.error && (
                            <div className="mt-1 text-[10px] text-rose-300 break-words">{c.error}</div>
                          )}
                          {!c.passed && !c.error && (
                            <div className="mt-1 text-[10px] text-slate-300 space-y-0.5 break-all">
                              <div>Exp: <span className="text-emerald-300">{c.expected}</span></div>
                              <div>Got: <span className="text-rose-300">{c.actual}</span></div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {result && result.stdout.length > 0 && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-2.5 font-mono-code text-[11px] text-slate-300">
                <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">Console Output</div>
                {result.stdout.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

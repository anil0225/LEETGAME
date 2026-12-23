import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Eye,
  FlaskConical,
  Lightbulb,
  Lock,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Swords,
  Terminal,
  Trophy,
  X,
} from 'lucide-react';
import { BossEncounter, BossRunResult, CustomCaseResult, Language, WorldDefinition, WorldId } from '../types/game';
import { ALL_WORLDS, getNextRecommendedWorld, isWorldUnlocked, LANGUAGE_NUANCES, SYNTAX_CARDS } from '../content/curriculum';
import { WORLD_TO_PILLAR } from '../content/storyCampaign';
import { useGameStore } from '../store/gameStore';
import { runBossCode, runCustomBossCase } from '../runners/codeRunner';
import { CodeEditor } from './CodeEditor';
import { Boss3DStage } from './three/Boss3DStage';
import { ComplexityChart } from './ComplexityChart';
import { InlineMarkdown } from './InlineMarkdown';
import { buildXShareUrl, formatBossVictoryShareText } from '../lib/shareCards';
import { sfx } from '../lib/audio';

interface Props {
  world: WorldDefinition;
  boss?: BossEncounter;
  bountyId?: string;
  usedBossSkip?: boolean;
  onVictoryBackToMap: () => void;
  onSelectNextWorld?: (worldId: WorldId) => void;
  onOpenCodex: () => void;
}

type LeftTab = 'briefing' | 'oracle' | 'syntax';
type BottomTab = 'telemetry' | 'custom';

export const BossArena: React.FC<Props> = ({
  world,
  boss: bossOverride,
  bountyId,
  usedBossSkip,
  onVictoryBackToMap,
  onSelectNextWorld,
  onOpenCodex,
}) => {
  const boss = bossOverride || world.boss;
  const codeStorageKey = bountyId ? `${world.id}:${bountyId}` : world.id;

  const {
    preferredLanguage,
    setLanguage,
    soundEnabled,
    worldProgress,
    savedCode,
    equippedSigilSkin,
    bossQuickStartDismissed,
    dismissBossQuickStart,
    saveDraftCode,
    recordHintUsed,
    sealAndStartReforge,
    markStage3Victory,
    discoverNuances,
    recordPatternTelemetry,
  } = useGameStore();

  const lang: Language = preferredLanguage;
  const progress = worldProgress[world.id];
  const needsReforge = !bountyId && Boolean(progress?.needsReforgeRetry);
  const nextRecommendedWorld = useMemo(() => {
    const curIdx = ALL_WORLDS.findIndex((w) => w.id === world.id);
    const forward = ALL_WORLDS.find(
      (w, idx) =>
        idx > curIdx &&
        isWorldUnlocked(w, worldProgress) &&
        !worldProgress[w.id]?.stage3Cleared
    );
    if (forward) return forward;
    const rec = getNextRecommendedWorld(worldProgress);
    return rec && rec.id !== world.id ? rec : null;
  }, [worldProgress, world.id]);

  const [leftTab, setLeftTab] = useState<LeftTab>('briefing');
  const [bottomTab, setBottomTab] = useState<BottomTab>('telemetry');
  const [code, setCode] = useState<string>(
    () => savedCode[codeStorageKey]?.[lang] ?? boss.starterCode[lang]
  );
  const [running, setRunning] = useState(false);
  const [runStatus, setRunStatus] = useState<string>('');
  const [result, setResult] = useState<BossRunResult | null>(null);
  const [runCounter, setRunCounter] = useState(0);
  const [unlockedHintTier, setUnlockedHintTier] = useState<number>(
    bountyId ? 0 : progress?.highestHintUsed || 0
  );
  const [victoryInfo, setVictoryInfo] = useState<{
    starsEarned: number;
    xpEarned: number;
    newlyDiscovered: string[];
    reforgeRequired?: boolean;
  } | null>(null);
  const [liveNuanceAlert, setLiveNuanceAlert] = useState<string[]>([]);
  const [copiedBossShare, setCopiedBossShare] = useState(false);

  // Custom Testcase Auto-Oracle state
  const [customArgsText, setCustomArgsText] = useState<string>(() =>
    JSON.stringify(boss.shield1[0]?.args || [])
  );
  const [customResult, setCustomResult] = useState<CustomCaseResult | null>(null);
  const [customRunning, setCustomRunning] = useState(false);

  useEffect(() => {
    const draft = useGameStore.getState().savedCode[codeStorageKey]?.[lang];
    setCode(draft ?? boss.starterCode[lang]);
    setResult(null);
    setVictoryInfo(null);
    setLiveNuanceAlert([]);
    setCustomArgsText(JSON.stringify(boss.shield1[0]?.args || []));
    setCustomResult(null);
    setUnlockedHintTier(bountyId ? 0 : useGameStore.getState().worldProgress[world.id]?.highestHintUsed || 0);
  }, [codeStorageKey, lang, boss.starterCode, boss.shield1, bountyId, world.id]);

  const handleCodeChange = (next: string) => {
    setCode(next);
    saveDraftCode(codeStorageKey, lang, next);
  };

  const handleResetCode = () => {
    sfx.click(soundEnabled);
    handleCodeChange(boss.starterCode[lang]);
  };

  const handleInsertSyntax = (snippet: string) => {
    sfx.click(soundEnabled);
    const updated =
      lang === 'python'
        ? `${code.trimEnd()}\n\n# --- Syntax Snippet ---\n${snippet}\n`
        : `${code.trimEnd()}\n\n// --- Syntax Snippet ---\n${snippet}\n`;
    handleCodeChange(updated);
  };

  const handleRevealHint = (tier: number) => {
    sfx.click(soundEnabled);
    const nextTier = Math.max(unlockedHintTier, tier);
    setUnlockedHintTier(nextTier);
    if (!bountyId) {
      recordHintUsed(world.id, nextTier);
    }
  };

  const handleSealAndReforge = () => {
    sfx.shieldBreak(soundEnabled);
    sealAndStartReforge(world.id);
    setUnlockedHintTier(0);
    setLeftTab('briefing');
    setVictoryInfo(null);
    setResult(null);
    handleCodeChange(boss.starterCode[lang]);
  };

  const handleRun = async () => {
    if (running) return;
    setRunning(true);
    setBottomTab('telemetry');
    setRunStatus('Initializing execution sandbox...');
    setVictoryInfo(null);
    sfx.laserCast(soundEnabled);

    const runRes = await runBossCode(boss, lang, code, LANGUAGE_NUANCES, (st) => setRunStatus(st));
    setResult(runRes);
    setRunCounter((c) => c + 1);
    setRunning(false);
    setRunStatus('');

    const pillar = WORLD_TO_PILLAR[world.id];
    recordPatternTelemetry(pillar, {
      attempts: 1,
      passes: runRes.allPassed ? 1 : 0,
      edgeFails: runRes.shields[0].passed && !runRes.shields[1].passed ? 1 : 0,
      scaleFails: runRes.shields[0].passed && runRes.shields[1].passed && !runRes.shields[2].passed ? 1 : 0,
    });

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
        bountyId,
        nuanceIds: [...boss.worldNuanceIds, ...runRes.detectedNuanceIds],
      });
      setVictoryInfo({
        starsEarned: outcome.starsEarned,
        xpEarned: outcome.xpEarned,
        newlyDiscovered: newlyFromWorld,
        reforgeRequired: outcome.reforgeRequired,
      });
    } else if (runRes.shields.some((s) => s.passed)) {
      sfx.shieldBreak(soundEnabled);
    } else {
      sfx.error(soundEnabled);
    }
  };

  const handleRunCustom = async () => {
    if (customRunning) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(customArgsText);
      if (!Array.isArray(parsed)) {
        setCustomResult({
          ok: false,
          matchesOracle: false,
          durationMs: 0,
          stdout: [],
          error: 'Custom input must be a JSON array of function arguments, e.g. [[2,7,11,15], 9].',
        });
        return;
      }
    } catch {
      setCustomResult({
        ok: false,
        matchesOracle: false,
        durationMs: 0,
        stdout: [],
        error: 'Invalid JSON syntax. Wrap arguments in an array like [[1,2,3], 4].',
      });
      return;
    }
    setCustomRunning(true);
    sfx.click(soundEnabled);
    const res = await runCustomBossCase(boss, lang, code, parsed);
    setCustomResult(res);
    setCustomRunning(false);
    if (res.ok && res.matchesOracle) sfx.step(soundEnabled);
    else sfx.error(soundEnabled);
  };

  const sortedSyntaxCards = useMemo(() => {
    const rel = new Set(boss.relevantSyntaxIds);
    return [...SYNTAX_CARDS].sort((a, b) => Number(rel.has(b.id)) - Number(rel.has(a.id)));
  }, [boss.relevantSyntaxIds]);

  const shieldsBroken = result ? result.shields.filter((s) => s.passed).length : 0;

  return (
    <div className="space-y-4">
      {/* Live 3D Animated Boss Combat Arena */}
      <Boss3DStage
        world={world}
        boss={bossOverride}
        sigilSkin={equippedSigilSkin}
        running={running}
        result={result}
        runCounter={runCounter}
      />

      {/* Dismissible First-Time Boss Quick-Start Strip */}
      {!bossQuickStartDismissed && (
        <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-200">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="font-bold text-cyan-300 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Boss Quick-Start:
            </span>
            <span>
              <strong className="text-white">3 Shields:</strong> I Correctness → II Edge Cases → III Big-O Scale
            </span>
            <span>
              <strong className="text-amber-300">Stuck?</strong> Check <strong>Oracle</strong> (4 hint tiers) or <strong>Syntax</strong> tabs
            </span>
            <span>
              <strong className="text-emerald-300">Strike:</strong> Press <kbd className="rounded bg-slate-900 border border-slate-700 px-1.5 py-0.5 font-mono-code text-[10px]">Cmd/Ctrl+Enter</kbd>
            </span>
          </div>
          <button
            onClick={dismissBossQuickStart}
            aria-label="Dismiss quick-start strip"
            className="flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-slate-950/60 px-2.5 py-1 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/20 cursor-pointer shrink-0"
          >
            Got it <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Tier-4 Study Mode / Re-Forge Banner */}
      {needsReforge && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-3 text-xs text-amber-100">
          <div className="flex items-start gap-2.5">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <strong className="text-amber-300">Tier-4 Study Mode Active:</strong> You inspected the full reference solution. When ready to prove mastery from memory, click <strong>Seal &amp; Re-Forge</strong> to reset the editor and earn your clear!
            </div>
          </div>
          <button
            onClick={handleSealAndReforge}
            className="rounded-xl border border-amber-400/70 bg-amber-500/25 px-4 py-2 text-xs font-bold text-amber-100 hover:bg-amber-500/35 cursor-pointer"
          >
            Seal Solution &amp; Re-Forge →
          </button>
        </div>
      )}

      {/* Companion Bit Live Language Nuance Alert */}
      {liveNuanceAlert.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-3 text-sm text-amber-100"
        >
          <div className="flex items-start gap-3">
            <img
              src="./art/companion-bit.jpg"
              alt="Bit"
              className="h-10 w-10 shrink-0 rounded-xl border border-amber-400/60 object-cover bg-slate-900"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div>
              <div className="flex items-center gap-1.5 font-bold text-amber-300">
                <AlertTriangle className="h-4 w-4" /> Bit caught a Language Nuance &amp; logged it to your Cheat Codex!
              </div>
              {liveNuanceAlert.map((nid) => {
                const n = LANGUAGE_NUANCES.find((x) => x.id === nid);
                if (!n) return null;
                return (
                  <div key={nid} className="mt-1 text-xs text-amber-100/90">
                    <strong><InlineMarkdown text={n.title} />:</strong> <InlineMarkdown text={n.explanation} />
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
          className={`rounded-2xl border p-5 ${
            victoryInfo.reforgeRequired
              ? 'border-amber-400/60 bg-amber-500/15'
              : 'border-emerald-400/60 bg-gradient-to-r from-emerald-500/20 via-cyan-500/15 to-amber-500/20 arcane-glow-emerald'
          }`}
        >
          {victoryInfo.reforgeRequired ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="font-display text-lg font-bold text-amber-200">
                  All 3 Shields Passed in Study Mode!
                </div>
                <p className="text-xs text-amber-100">
                  Your solution works! Now seal the Tier-4 reference and reconstruct it cleanly from memory to unlock World progression and XP.
                </p>
              </div>
              <button
                onClick={handleSealAndReforge}
                className="rounded-xl border border-amber-400/70 bg-amber-500/30 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-500/40 cursor-pointer"
              >
                Seal &amp; Re-Forge Now →
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-display text-xl font-bold text-emerald-200">
                  <Trophy className="h-6 w-6 text-amber-400" />
                  {bountyId ? `BOUNTY CLAIMED — ${boss.problemTitle}!` : `BOSS SLAIN — ${world.name} Mastered!`}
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
                  <span className="text-emerald-200">Pattern Grimoire Updated!</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {nextRecommendedWorld && onSelectNextWorld && (
                  <button
                    onClick={() => {
                      sfx.click(soundEnabled);
                      onSelectNextWorld(nextRecommendedWorld.id);
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-cyan-400/70 bg-gradient-to-r from-cyan-500/35 to-emerald-500/35 px-4 py-2 text-xs font-bold text-white hover:brightness-110 arcane-glow-cyan cursor-pointer"
                  >
                    Next World: {nextRecommendedWorld.name} <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
                {(() => {
                  const bossShare = formatBossVictoryShareText({
                    problemTitle: boss.problemTitle,
                    starsEarned: victoryInfo.starsEarned,
                    estimatedComplexity:
                      result?.complexityProfile?.estimatedClass || boss.expectedComplexity.time,
                    scaleMs: result?.shields[2]?.totalMs,
                    language: lang,
                    hintsUsed: unlockedHintTier,
                  });
                  return (
                    <>
                      <button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(bossShare);
                            sfx.victory(soundEnabled);
                            setCopiedBossShare(true);
                            window.setTimeout(() => setCopiedBossShare(false), 2200);
                          } catch {
                            // Ignore clipboard failure
                          }
                        }}
                        className="flex items-center gap-1.5 rounded-xl border border-violet-400/55 bg-violet-500/20 px-3.5 py-2 text-xs font-bold text-violet-100 hover:bg-violet-500/30 cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        {copiedBossShare ? 'Share Card Copied!' : 'Share Boss Kill'}
                      </button>
                      <a
                        href={buildXShareUrl(bossShare)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50"
                      >
                        X
                      </a>
                    </>
                  );
                })()}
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
                  Return to Skill Tree
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Main Split Arena */}
      <div className="grid gap-4 lg:grid-cols-[430px_1fr]">
        {/* Left Tactical Panel */}
        <div className="arcane-panel flex flex-col rounded-2xl overflow-hidden lg:max-h-[720px]">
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
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    <InlineMarkdown text={boss.statement} />
                  </p>
                </div>

                <div>
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-400">Constraints</div>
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
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-400">Examples</div>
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
                          <InlineMarkdown text={ex.explanation} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}

            {leftTab === 'oracle' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <strong>Graduated Oracle Hints:</strong> 0 hints = 3★, Tiers 1–2 = 2★, Tier 3 = 1★. Viewing Tier 4 enters Study Mode until you click <strong>Seal &amp; Re-Forge</strong>!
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
                    title: 'Tier 4 — Walkthrough & Full Solution (Requires Re-Forge)',
                    body: boss.oracleHints.tier4Walkthrough,
                    code: boss.referenceSolution[lang],
                  },
                ].map((h) => {
                  const unlocked = unlockedHintTier >= h.tier;
                  return (
                    <div key={h.tier} className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-2">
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
                          {h.body && (
                            <p className="text-xs leading-relaxed text-slate-300">
                              <InlineMarkdown text={h.body} />
                            </p>
                          )}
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
                  Check idioms freely with zero star penalty!
                </div>
                {sortedSyntaxCards.map((card) => {
                  const isRelevant = boss.relevantSyntaxIds.includes(card.id);
                  const entry = card[lang];
                  return (
                    <div
                      key={card.id}
                      className={`rounded-xl border p-3 space-y-2 ${
                        isRelevant ? 'border-emerald-400/40 bg-emerald-500/5' : 'border-slate-800 bg-slate-950/70'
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

        {/* Right Panel: Code Editor + Telemetry / Custom Auto-Oracle */}
        <div className="flex min-w-0 flex-col gap-3">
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
                  <span className="sm:hidden">Python</span>
                  <span className="hidden sm:inline">Python 3 (WASM)</span>
                </button>
                <button
                  onClick={() => setLanguage('javascript')}
                  className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                    lang === 'javascript'
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="sm:hidden">JS</span>
                  <span className="hidden sm:inline">JavaScript (Worker)</span>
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
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-cyan-400/60 bg-gradient-to-r from-cyan-500/30 to-emerald-500/30 px-5 py-2.5 sm:py-2 text-xs font-bold text-white hover:brightness-110 disabled:opacity-50 arcane-glow-cyan cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {running ? runStatus || 'Running...' : 'Strike Boss (Cmd/Ctrl+Enter)'}
            </button>
          </div>

          <div className="h-[280px] sm:h-[340px]">
            <CodeEditor value={code} language={lang} onChange={handleCodeChange} onRunShortcut={handleRun} />
          </div>

          {/* Bottom Tabbed Panel: 3-Shield Combat Telemetry + Big-O Profiler OR Custom Auto-Oracle */}
          <div className="arcane-panel rounded-2xl overflow-hidden min-h-[215px]">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/80 px-3">
              <div className="flex gap-1 text-xs font-bold">
                <button
                  onClick={() => setBottomTab('telemetry')}
                  className={`flex items-center gap-1.5 px-3 py-2.5 border-b-2 transition cursor-pointer ${
                    bottomTab === 'telemetry'
                      ? 'border-cyan-400 text-cyan-200'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Terminal className="h-3.5 w-3.5" /> 3-Shield Telemetry &amp; Big-O
                </button>
                <button
                  onClick={() => setBottomTab('custom')}
                  className={`flex items-center gap-1.5 px-3 py-2.5 border-b-2 transition cursor-pointer ${
                    bottomTab === 'custom'
                      ? 'border-amber-400 text-amber-200'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FlaskConical className="h-3.5 w-3.5" /> Custom Test Auto-Oracle
                </button>
              </div>
              {result && bottomTab === 'telemetry' && (
                <span
                  className={`rounded-md px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                    result.allPassed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {result.allPassed ? 'ALL 3 SHIELDS SHATTERED' : `${shieldsBroken}/3 BROKEN`}
                </span>
              )}
            </div>

            <div className="p-4 space-y-3">
              {bottomTab === 'telemetry' ? (
                <>
                  {!result && !running && (
                    <div className="flex items-center gap-2 text-xs text-slate-400 py-4">
                      <Sparkles className="h-4 w-4 text-cyan-400" />
                      Write <code className="text-cyan-300">{boss.functionName}</code> and click <strong>Strike Boss</strong> to test Correctness, Edge Cases, and Empirical Big-O Scaling!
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

                  {result?.complexityProfile && (
                    <ComplexityChart
                      profile={result.complexityProfile}
                      targetTime={boss.expectedComplexity.time}
                    />
                  )}

                  {result && !result.fatalError && (
                    <div className="grid gap-3 md:grid-cols-3">
                      {result.shields.map((sh) => (
                        <div
                          key={sh.shield}
                          className={`rounded-xl border p-3 space-y-2 ${
                            sh.passed ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-rose-500/35 bg-rose-500/5'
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
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <span>
                      Enter custom function arguments as a JSON array to test your code directly against the <strong>Reference Oracle</strong>:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[...boss.shield1.slice(0, 1), ...boss.shield2.slice(0, 2)].map((preset) => (
                        <button
                          key={preset.id}
                          onClick={() => setCustomArgsText(JSON.stringify(preset.args))}
                          className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300 hover:border-amber-400/50 cursor-pointer"
                        >
                          Load: {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customArgsText}
                      onChange={(e) => setCustomArgsText(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono-code text-xs text-cyan-200 focus:border-amber-400/50 focus:outline-none"
                    />
                    <button
                      disabled={customRunning}
                      onClick={handleRunCustom}
                      className="rounded-xl border border-amber-400/60 bg-amber-500/20 px-4 py-2 text-xs font-bold text-amber-100 hover:bg-amber-500/30 disabled:opacity-50 cursor-pointer"
                    >
                      {customRunning ? 'Testing...' : 'Run vs Oracle'}
                    </button>
                  </div>

                  {customResult && (
                    <div
                      className={`rounded-xl border p-3 font-mono-code text-xs space-y-1.5 ${
                        customResult.ok && customResult.matchesOracle
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" />
                          {customResult.ok
                            ? customResult.matchesOracle
                              ? 'MATCHES REFERENCE ORACLE!'
                              : 'DIFFERS FROM REFERENCE ORACLE'
                            : 'EXECUTION ERROR'}
                        </span>
                        <span className="text-[10px] text-slate-400">{customResult.durationMs}ms</span>
                      </div>
                      {customResult.error ? (
                        <div className="text-rose-200">{customResult.error}</div>
                      ) : (
                        <>
                          <div>Your Output: <strong className="text-white">{customResult.userOutput}</strong></div>
                          <div>Oracle Expected: <strong className="text-emerald-300">{customResult.oracleOutput}</strong></div>
                        </>
                      )}
                      {customResult.stdout.length > 0 && (
                        <div className="pt-1 border-t border-white/10 text-[11px] text-slate-300">
                          stdout: {customResult.stdout.join(' | ')}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

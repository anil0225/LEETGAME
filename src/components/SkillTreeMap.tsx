import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  CloudFog,
  Crown,
  FastForward,
  Flame,
  Lock,
  Play,
  ScrollText,
  Sparkles,
  Star,
  Swords,
  Timer,
  Zap,
} from 'lucide-react';
import { ActId, StageKey, WorldDefinition, WorldId } from '../types/game';
import { ACTS, ALL_BOSS_ENTRIES, ALL_WORLDS, getNextRecommendedWorld, isWorldUnlocked } from '../content/curriculum';
import { ACT_STORIES, FOG_BOSS_PORTRAITS, getPlayerTitle } from '../content/storyCampaign';
import { useGameStore } from '../store/gameStore';
import { computeRustPercent, getRustStatus } from '../lib/rust';
import { sfx } from '../lib/audio';
import { Citadel3DMap } from './three/Citadel3DMap';

interface Props {
  onSelectWorld: (worldId: WorldId, opts?: { initialStage?: StageKey; bossSkip?: boolean }) => void;
  onOpenCodex: () => void;
  onOpenBlitz: () => void;
  onOpenInterview: () => void;
  onOpenRadar: () => void;
  onOpenStory: (act: ActId) => void;
}

export const SkillTreeMap: React.FC<Props> = ({
  onSelectWorld,
  onOpenCodex,
  onOpenBlitz,
  onOpenInterview,
  onOpenRadar,
  onOpenStory,
}) => {
  const { worldProgress, simulatedDaysOffset, soundEnabled, preferredLanguage } = useGameStore();
  const rank = getPlayerTitle(worldProgress);

  const recommended = getNextRecommendedWorld(worldProgress);
  const rustedWorlds = ALL_WORLDS.filter((w) => {
    const r = computeRustPercent(worldProgress[w.id], Date.now(), simulatedDaysOffset);
    return r >= 15;
  });

  const handleLaunch = (w: WorldDefinition, opts?: { initialStage?: StageKey; bossSkip?: boolean }) => {
    sfx.click(soundEnabled);
    onSelectWorld(w.id, opts);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      {/* Interactive 3D Arcane Citadel Overworld */}
      <Citadel3DMap onSelectWorld={(worldId) => onSelectWorld(worldId)} />

      {/* Hero Mission Command */}
      <div className="arcane-panel rounded-2xl p-6 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" /> {ALL_BOSS_ENTRIES.length} Dual-Language Coding Bosses
              </span>
              <span className={`rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-[11px] font-bold ${rank.color}`}>
                Title: {rank.title}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
              Restore the Shattered Lattice. Solve Any LeetCode Problem.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Train through <strong>Live 3D Visual Labs</strong>, <strong>Tactical Loadouts</strong>,{' '}
              <strong>3-Shield {preferredLanguage === 'python' ? 'Python' : 'JavaScript'} Bosses &amp; Bounties</strong>, and{' '}
              <strong>Timed Blind Mock Interviews</strong> while tracking your weak spots on the Mastery Radar.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {recommended && (
              <button
                onClick={() => handleLaunch(recommended)}
                className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/60 bg-gradient-to-r from-cyan-500/30 to-emerald-500/30 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:brightness-110 arcane-glow-cyan cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Next: {recommended.name}
              </button>
            )}
            <button
              onClick={onOpenInterview}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-violet-400/50 bg-violet-500/20 px-4 py-2.5 text-xs font-bold text-violet-100 hover:bg-violet-500/30 cursor-pointer"
            >
              <Timer className="h-4 w-4" /> Mock Interview
            </button>
            <button
              onClick={onOpenRadar}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-100 hover:bg-emerald-500/25 cursor-pointer"
            >
              <Activity className="h-4 w-4" /> Mastery Radar
            </button>
            <button
              onClick={onOpenBlitz}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/50 bg-rose-500/20 px-4 py-2.5 text-xs font-bold text-rose-100 hover:bg-rose-500/30 cursor-pointer"
            >
              <Zap className="h-4 w-4 text-amber-300" /> 60s Blitz 3D
            </button>
            <button
              onClick={onOpenCodex}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
            >
              <BookOpen className="h-4 w-4" /> Cheat Codex
            </button>
          </div>
        </div>
      </div>

      {/* Spaced-Repetition Rust Refresher Strip */}
      {rustedWorlds.length > 0 && (
        <div className="rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-orange-200">
            <AlertCircle className="h-5 w-5 text-orange-400 shrink-0" />
            <span>
              <strong>{rustedWorlds.length} Mastered World{rustedWorlds.length > 1 ? 's' : ''} Building Rust:</strong>{' '}
              Quick refresher drills restore 100% sharpness and grow FSRS memory stability.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {rustedWorlds.slice(0, 3).map((w) => {
              const r = computeRustPercent(worldProgress[w.id], Date.now(), simulatedDaysOffset);
              return (
                <button
                  key={w.id}
                  onClick={() => handleLaunch(w, { initialStage: w.visualPuzzle ? 'stage1' : 'stage2' })}
                  className="rounded-lg border border-orange-400/50 bg-orange-500/20 px-3 py-1.5 text-xs font-semibold text-orange-100 hover:bg-orange-500/30 cursor-pointer"
                >
                  Polish {w.name} ({r}% rust)
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5 Acts DAG Skill Tree */}
      <div className="space-y-6">
        {ACTS.map((act) => {
          const actWorlds = ALL_WORLDS.filter((w) => w.act === act.id);
          const actCleared = actWorlds.filter((w) => worldProgress[w.id]?.stage3Cleared).length;

          const story = ACT_STORIES[act.id];
          return (
            <section key={act.id} className="arcane-panel overflow-hidden rounded-2xl">
              {/* Atmospheric Illustrated Act Biome Banner */}
              <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b border-slate-800/80 bg-slate-950">
                <img
                  src={story.bannerArt}
                  alt={story.biomeName}
                  className="h-full w-full object-cover opacity-55"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#070b14]/95 via-[#070b14]/70 to-[#070b14]/40" />
                <div className="absolute inset-0 flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md border border-cyan-500/40 bg-cyan-500/20 px-2 py-0.5 font-mono-code text-[11px] font-bold text-cyan-200 backdrop-blur-sm">
                        {act.roman}
                      </span>
                      <h2 className="font-display text-lg sm:text-xl font-bold text-white drop-shadow">
                        {act.title} — <span className="text-amber-300/90">{story.biomeName}</span>
                      </h2>
                    </div>
                    <p className="mt-1 text-xs text-slate-300 max-w-2xl">{act.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => {
                        sfx.click(soundEnabled);
                        onOpenStory(act.id);
                      }}
                      className="flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-black/60 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/20 backdrop-blur-md cursor-pointer"
                    >
                      <ScrollText className="h-3.5 w-3.5" /> Story Briefing
                    </button>
                    <div className="rounded-xl border border-slate-700/80 bg-black/60 px-3 py-1.5 font-mono-code text-xs text-slate-200 backdrop-blur-md">
                      Cleared: <strong className="text-emerald-300">{actCleared}</strong> / {actWorlds.length}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5">
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {actWorlds.map((world) => {
                  const unlocked = isWorldUnlocked(world, worldProgress);
                  const prog = worldProgress[world.id];
                  const isRec = recommended?.id === world.id;
                  const rustPct = computeRustPercent(prog, Date.now(), simulatedDaysOffset);
                  const rustSt = getRustStatus(rustPct);

                  const borderStyle = world.isFogGauntlet
                    ? unlocked
                      ? 'border-rose-500/50 bg-gradient-to-br from-rose-950/40 to-slate-950/90 hover:border-rose-400'
                      : 'border-slate-800/80 bg-slate-950/50 opacity-60'
                    : prog?.stage3Cleared
                      ? 'border-emerald-500/45 bg-gradient-to-br from-emerald-950/30 to-slate-950/90 hover:border-emerald-400'
                      : isRec
                        ? 'border-cyan-400/70 bg-gradient-to-br from-cyan-950/35 to-slate-950/90 arcane-glow-cyan'
                        : unlocked
                          ? 'border-slate-700/80 bg-slate-950/80 hover:border-cyan-400/50'
                          : 'border-slate-800/70 bg-slate-950/40 opacity-55';

                  return (
                    <motion.div
                      key={world.id}
                      whileHover={unlocked ? { y: -2 } : undefined}
                      className={`relative flex flex-col justify-between rounded-2xl border p-4 transition ${borderStyle}`}
                    >
                      <div className="space-y-2.5">
                        {/* Top Badges */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {FOG_BOSS_PORTRAITS[world.id] ? (
                              <img
                                src={FOG_BOSS_PORTRAITS[world.id]}
                                alt={world.name}
                                className="h-9 w-9 shrink-0 rounded-lg border border-rose-500/50 object-cover bg-slate-950"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            ) : (
                              <span
                                className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                                  world.isFogGauntlet
                                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                                    : world.isOptionalPrologue
                                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                                      : prog?.stage3Cleared
                                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                        : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                                }`}
                              >
                                {!unlocked ? (
                                  <Lock className="h-4 w-4 text-slate-500" />
                                ) : world.id === 'fog-act-4' ? (
                                  <Crown className="h-4 w-4" />
                                ) : world.isFogGauntlet ? (
                                  <CloudFog className="h-4 w-4" />
                                ) : world.isOptionalPrologue ? (
                                  <Flame className="h-4 w-4" />
                                ) : prog?.stage3Cleared ? (
                                  <CheckCircle2 className="h-4 w-4" />
                                ) : (
                                  <Swords className="h-4 w-4" />
                                )}
                              </span>
                            )}
                            <div>
                              <h3 className="text-sm font-bold text-slate-100 leading-tight">
                                {world.name}
                              </h3>
                              <div className="text-[11px] text-slate-400">{world.boss.problemTitle}</div>
                            </div>
                          </div>

                          {/* Stars */}
                          <div className="flex gap-0.5">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`h-3.5 w-3.5 ${
                                  (prog?.stars || 0) >= s
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-700'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Recommended / Rust / Prereq Chips */}
                        <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                          {isRec && (
                            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-cyan-200">
                              RECOMMENDED NEXT
                            </span>
                          )}
                          {world.isOptionalPrologue && (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-200">
                              BEGINNER PROLOGUE
                            </span>
                          )}
                          {world.isFogGauntlet && (
                            <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-rose-200">
                              GRIMOIRE SEALED
                            </span>
                          )}
                          {rustSt !== 'pristine' && (
                            <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-orange-200">
                              RUST {rustPct}%
                            </span>
                          )}
                          {world.bountyBosses && world.bountyBosses.length > 0 && (
                            <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-violet-200">
                              +{world.bountyBosses.length} BOUNT{world.bountyBosses.length > 1 ? 'IES' : 'Y'}
                            </span>
                          )}
                        </div>

                        {/* 3-Stage Pips */}
                        <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] font-mono-code">
                          <div
                            className={`rounded-md border px-1.5 py-1 text-center ${
                              !world.visualPuzzle
                                ? 'border-slate-800/50 text-slate-600'
                                : prog?.stage1Cleared
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-800 bg-slate-900/70 text-slate-500'
                            }`}
                          >
                            {world.visualPuzzle ? '1. Lab' : '—'}
                          </div>
                          <div
                            className={`rounded-md border px-1.5 py-1 text-center ${
                              prog?.stage2Cleared
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                : 'border-slate-800 bg-slate-900/70 text-slate-500'
                            }`}
                          >
                            {world.visualPuzzle ? '2. Scout' : '1. Blind'}
                          </div>
                          <div
                            className={`rounded-md border px-1.5 py-1 text-center ${
                              prog?.stage3Cleared
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                : 'border-slate-800 bg-slate-900/70 text-slate-500'
                            }`}
                          >
                            {world.visualPuzzle ? '3. Boss' : '2. Boss'}
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="mt-3.5 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        {unlocked ? (
                          <>
                            <button
                              onClick={() => handleLaunch(world)}
                              className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                                world.isFogGauntlet
                                  ? 'border-rose-400/50 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30'
                                  : 'border-cyan-400/40 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25'
                              }`}
                            >
                              {prog?.stage3Cleared ? 'Replay / Drill' : 'Enter World'}
                            </button>
                            {!prog?.stage3Cleared && !world.isFogGauntlet && (
                              <button
                                title="Experienced? Skip directly to the Coding Boss to test out of this World!"
                                onClick={() => handleLaunch(world, { initialStage: 'stage3', bossSkip: true })}
                                className="flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20 cursor-pointer"
                              >
                                <FastForward className="h-3 w-3" /> Skip
                              </button>
                            )}
                          </>
                        ) : (
                          <div className="text-[11px] text-slate-500">
                            Requires: {world.prerequisites.join(', ')}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};

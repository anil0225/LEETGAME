import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CloudFog,
  Compass,
  Cpu,
  FastForward,
  RotateCcw,
  Sparkles,
  Swords,
} from 'lucide-react';
import { StageKey, WorldDefinition, WorldId } from '../types/game';
import { useGameStore } from '../store/gameStore';
import { computeRustPercent, getRustStatus } from '../lib/rust';
import { VisualLabRouter } from '../engines/VisualLabRouter';
import { Stage2Loadout } from './Stage2Loadout';
import { BossArena } from './BossArena';
import { sfx } from '../lib/audio';

interface Props {
  world: WorldDefinition;
  initialStage?: StageKey;
  bossSkipMode?: boolean;
  onBackToMap: () => void;
  onSelectWorld: (worldId: WorldId) => void;
  onOpenCodex: () => void;
}

export const WorldView: React.FC<Props> = ({
  world,
  initialStage,
  bossSkipMode = false,
  onBackToMap,
  onSelectWorld,
  onOpenCodex,
}) => {
  const {
    soundEnabled,
    worldProgress,
    simulatedDaysOffset,
    markStage1Cleared,
    markStage2Cleared,
    completeRustRefresher,
    resetWorld,
  } = useGameStore();

  const progress = worldProgress[world.id];
  const hasVisualLab = Boolean(world.visualPuzzle);

  const computeDefaultStage = (): StageKey => {
    if (initialStage) return initialStage;
    if (bossSkipMode) return 'stage3';
    if (!hasVisualLab) return progress?.stage2Cleared ? 'stage3' : 'stage2';
    if (!progress?.stage1Cleared) return 'stage1';
    if (!progress?.stage2Cleared) return 'stage2';
    return 'stage3';
  };

  const [stage, setStage] = useState<StageKey>(computeDefaultStage);
  const [stage1JustDone, setStage1JustDone] = useState(false);
  const [confirmWorldReset, setConfirmWorldReset] = useState(false);
  const [selectedBountyId, setSelectedBountyId] = useState<string | null>(null);

  useEffect(() => {
    setStage(computeDefaultStage());
    setStage1JustDone(false);
    setConfirmWorldReset(false);
    setSelectedBountyId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world.id, initialStage, bossSkipMode]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [world.id, stage, selectedBountyId]);

  const rustPct = computeRustPercent(progress, Date.now(), simulatedDaysOffset);
  const rustStatus = getRustStatus(rustPct);

  const handleStage1Done = () => {
    markStage1Cleared(world.id, world.boss.worldNuanceIds.slice(0, 1));
    setStage1JustDone(true);
    if (rustStatus !== 'pristine') {
      completeRustRefresher(world.id);
    }
  };

  const handleStage2Done = () => {
    markStage2Cleared(world.id);
    if (rustStatus !== 'pristine') {
      completeRustRefresher(world.id);
    }
    setStage('stage3');
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* World Header & 3-Stage Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              sfx.click(soundEnabled);
              onBackToMap();
            }}
            className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Skill Tree
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl font-bold text-slate-100">{world.name}</h1>
              {world.isFogGauntlet && (
                <span className="flex items-center gap-1 rounded-md border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-200">
                  <CloudFog className="h-3 w-3" /> Blind Fog Gauntlet
                </span>
              )}
              {bossSkipMode && (
                <span className="flex items-center gap-1 rounded-md border border-amber-500/50 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-200">
                  <FastForward className="h-3 w-3" /> Boss Skip Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">{world.subtitle}</p>
          </div>
        </div>

        {/* 3-Stage Navigation Tabs */}
        <div className="flex w-full lg:w-auto overflow-x-auto no-scrollbar items-center gap-2 pb-0.5">
          {hasVisualLab && (
            <button
              onClick={() => {
                sfx.click(soundEnabled);
                setStage('stage1');
              }}
              className={`whitespace-nowrap shrink-0 flex items-center gap-1.5 rounded-xl border px-3 sm:px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                stage === 'stage1'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 arcane-glow-cyan'
                  : progress?.stage1Cleared
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-slate-800 bg-slate-950/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              {progress?.stage1Cleared ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Cpu className="h-3.5 w-3.5" />}
              1. Visual Lab
            </button>
          )}

          <button
            onClick={() => {
              sfx.click(soundEnabled);
              setStage('stage2');
            }}
            className={`whitespace-nowrap shrink-0 flex items-center gap-1.5 rounded-xl border px-3 sm:px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              stage === 'stage2'
                ? 'border-amber-400 bg-amber-500/20 text-amber-100 arcane-glow-amber'
                : progress?.stage2Cleared
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-slate-800 bg-slate-950/80 text-slate-400 hover:text-slate-200'
            }`}
          >
            {progress?.stage2Cleared ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Compass className="h-3.5 w-3.5" />}
            {hasVisualLab ? '2. Tactical Loadout' : '1. Blind Diagnosis'}
          </button>

          <button
            onClick={() => {
              sfx.click(soundEnabled);
              setStage('stage3');
            }}
            className={`whitespace-nowrap shrink-0 flex items-center gap-1.5 rounded-xl border px-3 sm:px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              stage === 'stage3'
                ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                : progress?.stage3Cleared
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-slate-800 bg-slate-950/80 text-slate-400 hover:text-slate-200'
            }`}
          >
            {progress?.stage3Cleared ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Swords className="h-3.5 w-3.5" />}
            {hasVisualLab ? '3. Coding Boss' : '2. Mist Boss'}
          </button>

          {(progress?.stage1Cleared || progress?.stage2Cleared || progress?.stage3Cleared) && (
            !confirmWorldReset ? (
              <button
                title="Reset only this World's stages, stars & draft code"
                onClick={() => {
                  sfx.click(soundEnabled);
                  setConfirmWorldReset(true);
                }}
                className="whitespace-nowrap shrink-0 flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset World
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-xl border border-rose-400/60 bg-rose-950/60 px-2 py-1 text-[11px]">
                <span className="text-rose-200 font-semibold px-1">Reset {world.name}?</span>
                <button
                  onClick={() => {
                    resetWorld(world.id);
                    setConfirmWorldReset(false);
                    setStage1JustDone(false);
                    setStage(hasVisualLab ? 'stage1' : 'stage2');
                    sfx.shieldBreak(soundEnabled);
                  }}
                  className="rounded-lg bg-rose-500/35 px-2 py-1 font-bold text-rose-100 hover:bg-rose-500/50 cursor-pointer"
                >
                  Yes
                </button>
                <button
                  onClick={() => setConfirmWorldReset(false)}
                  className="rounded-lg bg-slate-800 px-2 py-1 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  No
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {/* Rust Refresher Notice */}
      {rustStatus !== 'pristine' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-2.5 text-xs text-orange-200">
          <span>
            <strong>Spaced-Repetition Rust ({rustPct}%):</strong> Complete any Visual Drill, Diagnosis, or Boss rematch here to polish this world back to 0% Rust (+45 XP)!
          </span>
        </div>
      )}

      {/* Stage 1: Visual Lab */}
      {stage === 'stage1' && world.visualPuzzle && (
        <div className="space-y-4">
          <VisualLabRouter
            config={world.visualPuzzle}
            soundEnabled={soundEnabled}
            onComplete={handleStage1Done}
          />
          {(stage1JustDone || progress?.stage1Cleared) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-5 py-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                Stage 1 Intuition Forge Complete! Ready to diagnose unseen problems with this pattern?
              </div>
              <button
                onClick={() => {
                  sfx.click(soundEnabled);
                  setStage('stage2');
                }}
                className="rounded-xl border border-emerald-400/60 bg-emerald-500/25 px-5 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-500/35 cursor-pointer"
              >
                Continue to Stage 2: Tactical Loadout →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Stage 2: Tactical Loadout */}
      {stage === 'stage2' && (
        <Stage2Loadout
          scenarios={world.diagnosisScenarios}
          isFogGauntlet={world.isFogGauntlet}
          soundEnabled={soundEnabled}
          onComplete={handleStage2Done}
        />
      )}

      {/* Stage 3: Coding Boss Arena + Multi-Boss Bounty Selector */}
      {stage === 'stage3' && (
        <div className="space-y-3">
          {world.bountyBosses && world.bountyBosses.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-2">
              <span className="px-2 text-[11px] font-bold uppercase tracking-wider text-amber-400">
                Encounters:
              </span>
              <button
                onClick={() => {
                  sfx.click(soundEnabled);
                  setSelectedBountyId(null);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  selectedBountyId === null
                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                }`}
              >
                ★ Flagship: {world.boss.problemTitle} ({progress?.stars || 0}★)
              </button>
              {world.bountyBosses.map((b) => {
                const bStars = progress?.bountyStars?.[b.id] || 0;
                return (
                  <button
                    key={b.id}
                    onClick={() => {
                      sfx.click(soundEnabled);
                      setSelectedBountyId(b.id);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      selectedBountyId === b.id
                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    Bounty [{b.difficulty}]: {b.problemTitle} {bStars > 0 ? `(${bStars}★)` : ''}
                  </button>
                );
              })}
            </div>
          )}

          <BossArena
            world={world}
            boss={
              selectedBountyId
                ? world.bountyBosses?.find((b) => b.id === selectedBountyId)
                : undefined
            }
            bountyId={selectedBountyId || undefined}
            usedBossSkip={bossSkipMode || (!progress?.stage1Cleared && !progress?.stage2Cleared)}
            onVictoryBackToMap={onBackToMap}
            onSelectNextWorld={onSelectWorld}
            onOpenCodex={onOpenCodex}
          />
        </div>
      )}
    </div>
  );
};

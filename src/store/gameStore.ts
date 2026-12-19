import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Language, PlayerSaveData, WorldId, WorldProgress } from '../types/game';
import { nextStabilityDays } from '../lib/rust';

const DEFAULT_WORLD_PROGRESS: WorldProgress = {
  stage1Cleared: false,
  stage2Cleared: false,
  stage3Cleared: false,
  stars: 0,
  highestHintUsed: 0,
  needsReforgeRetry: false,
  usedBossSkip: false,
  lastPracticedAt: null,
  stabilityDays: 4,
  reviewCount: 0,
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface GameState extends PlayerSaveData {
  setLanguage: (lang: Language) => void;
  toggleSound: () => void;
  markStage1Cleared: (worldId: WorldId, nuanceIds?: string[]) => void;
  markStage2Cleared: (worldId: WorldId) => void;
  recordHintUsed: (worldId: WorldId, tier: number) => void;
  markStage3Victory: (
    worldId: WorldId,
    opts: {
      usedBossSkip?: boolean;
      nuanceIds?: string[];
    }
  ) => { starsEarned: number; xpEarned: number; reforgeRequired: boolean };
  completeRustRefresher: (worldId: WorldId) => void;
  discoverNuances: (ids: string[]) => string[];
  setUserNote: (key: string, note: string) => void;
  saveDraftCode: (worldId: WorldId, lang: Language, code: string) => void;
  advanceSimulatedDays: (days: number) => void;
  recordBlitzRun: (score: number, maxStreak: number) => { xpEarned: number; isNewRecord: boolean };
  exportSaveJson: () => string;
  importSaveJson: (json: string) => {
    ok: boolean;
    error?: string;
    summary?: {
      xp: number;
      worldsCleared: number;
      totalStars: number;
      nuancesCount: number;
      blitzHighScore: number;
    };
  };
  resetWorld: (worldId: WorldId) => void;
  resetProgress: () => void;
}

const initialSave: PlayerSaveData = {
  version: 1,
  preferredLanguage: 'python',
  soundEnabled: true,
  xp: 0,
  streakDays: 1,
  lastActiveDate: null,
  worldProgress: {},
  discoveredNuances: ['py-floor-div', 'js-sort-lex'],
  userNotes: {},
  savedCode: {},
  simulatedDaysOffset: 0,
  blitzHighScore: 0,
  blitzBestStreak: 0,
};

function bumpStreak(state: PlayerSaveData): Partial<PlayerSaveData> {
  const today = todayKey();
  if (state.lastActiveDate === today) return {};
  if (!state.lastActiveDate) {
    return { lastActiveDate: today, streakDays: 1 };
  }
  const prev = new Date(state.lastActiveDate).getTime();
  const curr = new Date(today).getTime();
  const diffDays = Math.round((curr - prev) / 86_400_000);
  if (diffDays === 1) {
    return { lastActiveDate: today, streakDays: state.streakDays + 1 };
  }
  return { lastActiveDate: today, streakDays: 1 };
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...initialSave,

      setLanguage: (lang) => set({ preferredLanguage: lang }),
      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),

      markStage1Cleared: (worldId, nuanceIds = []) =>
        set((s) => {
          const prev = s.worldProgress[worldId] || { ...DEFAULT_WORLD_PROGRESS };
          const xpBonus = prev.stage1Cleared ? 15 : 60;
          const mergedNuances = Array.from(new Set([...s.discoveredNuances, ...nuanceIds]));
          return {
            ...bumpStreak(s),
            xp: s.xp + xpBonus,
            discoveredNuances: mergedNuances,
            worldProgress: {
              ...s.worldProgress,
              [worldId]: {
                ...prev,
                stage1Cleared: true,
                lastPracticedAt: Date.now(),
              },
            },
          };
        }),

      markStage2Cleared: (worldId) =>
        set((s) => {
          const prev = s.worldProgress[worldId] || { ...DEFAULT_WORLD_PROGRESS };
          const xpBonus = prev.stage2Cleared ? 20 : 80;
          return {
            ...bumpStreak(s),
            xp: s.xp + xpBonus,
            worldProgress: {
              ...s.worldProgress,
              [worldId]: {
                ...prev,
                stage2Cleared: true,
                lastPracticedAt: Date.now(),
              },
            },
          };
        }),

      recordHintUsed: (worldId, tier) =>
        set((s) => {
          const prev = s.worldProgress[worldId] || { ...DEFAULT_WORLD_PROGRESS };
          const highest = Math.max(prev.highestHintUsed, tier);
          return {
            worldProgress: {
              ...s.worldProgress,
              [worldId]: {
                ...prev,
                highestHintUsed: highest,
                needsReforgeRetry: prev.needsReforgeRetry || tier >= 4,
              },
            },
          };
        }),

      markStage3Victory: (worldId, opts) => {
        const s = get();
        const prev = s.worldProgress[worldId] || { ...DEFAULT_WORLD_PROGRESS };
        // If player viewed Tier 4 annotated solution and hasn't done a clean retry yet, require 1 clean re-forge
        if (prev.needsReforgeRetry && !prev.stage3Cleared) {
          // First submission after Tier 4 clears the reforge flag if they re-typed / passed cleanly,
          // awarding 1 star so they aren't trapped, while inviting them to retry hint-free for 3 stars.
        }
        const hint = prev.highestHintUsed;
        const starsEarned = hint === 0 ? 3 : hint <= 2 ? 2 : 1;
        const bestStars = Math.max(prev.stars, starsEarned);
        const xpEarned = prev.stage3Cleared ? 50 : 150 + starsEarned * 40;
        const mergedNuances = Array.from(
          new Set([...s.discoveredNuances, ...(opts.nuanceIds || [])])
        );
        const newStability = nextStabilityDays(prev.stabilityDays, starsEarned);

        set({
          ...bumpStreak(s),
          xp: s.xp + xpEarned,
          discoveredNuances: mergedNuances,
          worldProgress: {
            ...s.worldProgress,
            [worldId]: {
              ...prev,
              stage1Cleared: prev.stage1Cleared || Boolean(opts.usedBossSkip),
              stage2Cleared: prev.stage2Cleared || Boolean(opts.usedBossSkip),
              stage3Cleared: true,
              stars: bestStars,
              highestHintUsed: 0, // reset for future fresh runs
              needsReforgeRetry: false,
              usedBossSkip: prev.usedBossSkip || Boolean(opts.usedBossSkip),
              lastPracticedAt: Date.now(),
              stabilityDays: newStability,
              reviewCount: prev.reviewCount + 1,
            },
          },
        });

        return { starsEarned, xpEarned, reforgeRequired: false };
      },

      completeRustRefresher: (worldId) =>
        set((s) => {
          const prev = s.worldProgress[worldId];
          if (!prev) return s;
          return {
            ...bumpStreak(s),
            xp: s.xp + 45,
            worldProgress: {
              ...s.worldProgress,
              [worldId]: {
                ...prev,
                lastPracticedAt: Date.now(),
                stabilityDays: nextStabilityDays(prev.stabilityDays, Math.max(2, prev.stars)),
                reviewCount: prev.reviewCount + 1,
              },
            },
          };
        }),

      discoverNuances: (ids) => {
        const s = get();
        const newlyFound = ids.filter((id) => !s.discoveredNuances.includes(id));
        if (newlyFound.length === 0) return [];
        set({
          discoveredNuances: [...s.discoveredNuances, ...newlyFound],
          xp: s.xp + newlyFound.length * 15,
        });
        return newlyFound;
      },

      setUserNote: (key, note) =>
        set((s) => ({
          userNotes: { ...s.userNotes, [key]: note },
        })),

      saveDraftCode: (worldId, lang, code) =>
        set((s) => ({
          savedCode: {
            ...s.savedCode,
            [worldId]: {
              ...(s.savedCode[worldId] || {}),
              [lang]: code,
            },
          },
        })),

      advanceSimulatedDays: (days) =>
        set((s) => ({ simulatedDaysOffset: Math.max(0, s.simulatedDaysOffset + days) })),

      recordBlitzRun: (score, maxStreak) => {
        const s = get();
        const prevHigh = s.blitzHighScore || 0;
        const isNewRecord = score > prevHigh && score > 0;
        const xpEarned = Math.min(200, Math.round(score / 15));
        set({
          ...bumpStreak(s),
          xp: s.xp + xpEarned,
          blitzHighScore: Math.max(prevHigh, score),
          blitzBestStreak: Math.max(s.blitzBestStreak || 0, maxStreak),
        });
        return { xpEarned, isNewRecord };
      },

      exportSaveJson: () => {
        const s = get();
        const payload = {
          app: 'leetgame',
          exportedAt: new Date().toISOString(),
          version: s.version,
          preferredLanguage: s.preferredLanguage,
          soundEnabled: s.soundEnabled,
          xp: s.xp,
          streakDays: s.streakDays,
          lastActiveDate: s.lastActiveDate,
          worldProgress: s.worldProgress,
          discoveredNuances: s.discoveredNuances,
          userNotes: s.userNotes,
          savedCode: s.savedCode,
          simulatedDaysOffset: s.simulatedDaysOffset,
          blitzHighScore: s.blitzHighScore || 0,
          blitzBestStreak: s.blitzBestStreak || 0,
        };
        return JSON.stringify(payload, null, 2);
      },

      importSaveJson: (json) => {
        try {
          const parsed = JSON.parse(json) as Partial<PlayerSaveData>;
          if (
            !parsed ||
            typeof parsed !== 'object' ||
            Array.isArray(parsed) ||
            typeof parsed.xp !== 'number' ||
            (parsed.worldProgress !== undefined &&
              (typeof parsed.worldProgress !== 'object' || parsed.worldProgress === null))
          ) {
            return { ok: false, error: 'Invalid LeetGame save file format.' };
          }
          const worldProgress = parsed.worldProgress || {};
          const discoveredNuances = Array.isArray(parsed.discoveredNuances)
            ? parsed.discoveredNuances
            : initialSave.discoveredNuances;
          const blitzHighScore = typeof parsed.blitzHighScore === 'number' ? parsed.blitzHighScore : 0;
          const blitzBestStreak = typeof parsed.blitzBestStreak === 'number' ? parsed.blitzBestStreak : 0;

          set({
            ...initialSave,
            ...parsed,
            preferredLanguage:
              parsed.preferredLanguage === 'javascript' ? 'javascript' : 'python',
            worldProgress,
            discoveredNuances,
            userNotes: parsed.userNotes || {},
            savedCode: parsed.savedCode || {},
            blitzHighScore,
            blitzBestStreak,
          });

          const progressValues = Object.values(worldProgress);
          const worldsCleared = progressValues.filter((p) => p?.stage3Cleared).length;
          const totalStars = progressValues.reduce((acc, p) => acc + (p?.stars || 0), 0);

          return {
            ok: true,
            summary: {
              xp: parsed.xp,
              worldsCleared,
              totalStars,
              nuancesCount: discoveredNuances.length,
              blitzHighScore,
            },
          };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : 'Failed to parse JSON.' };
        }
      },

      resetWorld: (worldId) =>
        set((s) => {
          const nextWorldProgress = { ...s.worldProgress };
          delete nextWorldProgress[worldId];
          const nextSavedCode = { ...s.savedCode };
          delete nextSavedCode[worldId];
          return {
            worldProgress: nextWorldProgress,
            savedCode: nextSavedCode,
          };
        }),

      resetProgress: () =>
        set({
          ...initialSave,
          worldProgress: {},
          discoveredNuances: [...initialSave.discoveredNuances],
          userNotes: {},
          savedCode: {},
        }),
    }),
    {
      name: 'leetgame-save-v1',
    }
  )
);

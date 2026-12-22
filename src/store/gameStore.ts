import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ActId,
  InterviewRecord,
  Language,
  PatternTelemetry,
  PillarCategory,
  PlayerSaveData,
  SigilSkinId,
  WorldId,
  WorldProgress,
} from '../types/game';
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
  bountyStars: {},
};

const DEFAULT_TELEMETRY: PatternTelemetry = {
  attempts: 0,
  passes: 0,
  edgeFails: 0,
  scaleFails: 0,
  blitzHits: 0,
  blitzMisses: 0,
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
  sealAndStartReforge: (worldId: WorldId) => void;
  markStage3Victory: (
    worldId: WorldId,
    opts: {
      usedBossSkip?: boolean;
      nuanceIds?: string[];
      bountyId?: string;
    }
  ) => { starsEarned: number; xpEarned: number; reforgeRequired: boolean };
  completeRustRefresher: (worldId: WorldId) => void;
  discoverNuances: (ids: string[]) => string[];
  setUserNote: (key: string, note: string) => void;
  saveDraftCode: (codeKey: string, lang: Language, code: string) => void;
  advanceSimulatedDays: (days: number) => void;
  recordBlitzRun: (
    score: number,
    maxStreak: number,
    dailyMeta?: { dateKey: string; outcomes: ('hit' | 'miss')[] }
  ) => { xpEarned: number; isNewRecord: boolean };
  recordPatternTelemetry: (pillar: PillarCategory, delta: Partial<PatternTelemetry>) => void;
  recordInterviewSession: (record: InterviewRecord) => { xpEarned: number };
  markStoryActSeen: (act: ActId) => void;
  equipSigilSkin: (skin: SigilSkinId) => void;
  toggleFxQuality: () => void;
  dismissOnboarding: (track?: 'beginner' | 'patterns' | 'interview') => void;
  completeSpotlightTour: () => void;
  dismissBossQuickStart: () => void;
  markSyntaxDrillCleared: (drillId: string) => void;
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
  version: 2,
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
  dailyBlitzScores: {},
  patternStats: {},
  interviewHistory: [],
  seenStoryActs: [],
  equippedSigilSkin: 'initiate',
  syntaxDrillsCleared: [],
  fxQuality: 'ultra',
  onboardingDismissed: false,
  spotlightTourCompleted: false,
  bossQuickStartDismissed: false,
  starterTrack: 'beginner',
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

      sealAndStartReforge: (worldId) =>
        set((s) => {
          const prev = s.worldProgress[worldId] || { ...DEFAULT_WORLD_PROGRESS };
          return {
            worldProgress: {
              ...s.worldProgress,
              [worldId]: {
                ...prev,
                needsReforgeRetry: false,
                highestHintUsed: Math.min(prev.highestHintUsed, 3),
              },
            },
          };
        }),

      markStage3Victory: (worldId, opts) => {
        const s = get();
        const prev = s.worldProgress[worldId] || { ...DEFAULT_WORLD_PROGRESS };

        // Enforce Tier-4 Study -> Seal & Re-Forge gate on flagship boss clears
        if (!opts.bountyId && prev.needsReforgeRetry) {
          return { starsEarned: 0, xpEarned: 0, reforgeRequired: true };
        }

        const hint = prev.highestHintUsed;
        const starsEarned = hint === 0 ? 3 : hint <= 2 ? 2 : 1;
        const mergedNuances = Array.from(
          new Set([...s.discoveredNuances, ...(opts.nuanceIds || [])])
        );

        // Bonus Bounty Boss clear
        if (opts.bountyId) {
          const prevBounties = prev.bountyStars || {};
          const prevBountyStars = prevBounties[opts.bountyId] || 0;
          const xpEarned = prevBountyStars > 0 ? 45 : 140 + starsEarned * 30;
          set({
            ...bumpStreak(s),
            xp: s.xp + xpEarned,
            discoveredNuances: mergedNuances,
            worldProgress: {
              ...s.worldProgress,
              [worldId]: {
                ...prev,
                lastPracticedAt: Date.now(),
                bountyStars: {
                  ...prevBounties,
                  [opts.bountyId]: Math.max(prevBountyStars, starsEarned),
                },
              },
            },
          });
          return { starsEarned, xpEarned, reforgeRequired: false };
        }

        const bestStars = Math.max(prev.stars, starsEarned);
        const xpEarned = prev.stage3Cleared ? 50 : 150 + starsEarned * 40;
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
              highestHintUsed: 0,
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

      saveDraftCode: (codeKey, lang, code) =>
        set((s) => ({
          savedCode: {
            ...s.savedCode,
            [codeKey]: {
              ...(s.savedCode[codeKey] || {}),
              [lang]: code,
            },
          },
        })),

      advanceSimulatedDays: (days) =>
        set((s) => ({ simulatedDaysOffset: Math.max(0, s.simulatedDaysOffset + days) })),

      recordBlitzRun: (score, maxStreak, dailyMeta) => {
        const s = get();
        const prevHigh = s.blitzHighScore || 0;
        const isNewRecord = score > prevHigh && score > 0;
        const xpEarned = Math.min(200, Math.round(score / 15));
        const nextDaily = { ...(s.dailyBlitzScores || {}) };
        if (dailyMeta?.dateKey) {
          const prevDay = nextDaily[dailyMeta.dateKey];
          if (!prevDay || score >= prevDay.score) {
            nextDaily[dailyMeta.dateKey] = {
              score,
              streak: maxStreak,
              outcomes: dailyMeta.outcomes,
            };
          }
        }
        set({
          ...bumpStreak(s),
          xp: s.xp + xpEarned,
          blitzHighScore: Math.max(prevHigh, score),
          blitzBestStreak: Math.max(s.blitzBestStreak || 0, maxStreak),
          dailyBlitzScores: nextDaily,
        });
        return { xpEarned, isNewRecord };
      },

      recordPatternTelemetry: (pillar, delta) =>
        set((s) => {
          const prevStats = s.patternStats || {};
          const cur = prevStats[pillar] || { ...DEFAULT_TELEMETRY };
          return {
            patternStats: {
              ...prevStats,
              [pillar]: {
                attempts: cur.attempts + (delta.attempts || 0),
                passes: cur.passes + (delta.passes || 0),
                edgeFails: cur.edgeFails + (delta.edgeFails || 0),
                scaleFails: cur.scaleFails + (delta.scaleFails || 0),
                blitzHits: cur.blitzHits + (delta.blitzHits || 0),
                blitzMisses: cur.blitzMisses + (delta.blitzMisses || 0),
              },
            },
          };
        }),

      recordInterviewSession: (record) => {
        const s = get();
        const xpEarned = 100 + record.score * 2;
        set({
          ...bumpStreak(s),
          xp: s.xp + xpEarned,
          interviewHistory: [record, ...(s.interviewHistory || [])].slice(0, 20),
        });
        return { xpEarned };
      },

      markStoryActSeen: (act) =>
        set((s) => ({
          seenStoryActs: Array.from(new Set([...(s.seenStoryActs || []), act])),
        })),

      equipSigilSkin: (skin) => set({ equippedSigilSkin: skin }),

      toggleFxQuality: () =>
        set((s) => ({ fxQuality: s.fxQuality === 'lite' ? 'ultra' : 'lite' })),

      dismissOnboarding: (track) =>
        set((s) => ({
          onboardingDismissed: true,
          starterTrack: track || s.starterTrack || 'beginner',
        })),

      completeSpotlightTour: () => set({ spotlightTourCompleted: true }),

      dismissBossQuickStart: () => set({ bossQuickStartDismissed: true }),

      markSyntaxDrillCleared: (drillId) =>
        set((s) => {
          const prev = s.syntaxDrillsCleared || [];
          if (prev.includes(drillId)) return s;
          return {
            ...bumpStreak(s),
            xp: s.xp + 25,
            syntaxDrillsCleared: [...prev, drillId],
          };
        }),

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
          dailyBlitzScores: s.dailyBlitzScores || {},
          patternStats: s.patternStats || {},
          interviewHistory: s.interviewHistory || [],
          seenStoryActs: s.seenStoryActs || [],
          equippedSigilSkin: s.equippedSigilSkin || 'initiate',
          syntaxDrillsCleared: s.syntaxDrillsCleared || [],
          fxQuality: s.fxQuality || 'ultra',
          onboardingDismissed: Boolean(s.onboardingDismissed),
          spotlightTourCompleted: Boolean(s.spotlightTourCompleted),
          bossQuickStartDismissed: Boolean(s.bossQuickStartDismissed),
          starterTrack: s.starterTrack || 'beginner',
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
            patternStats: parsed.patternStats || {},
            interviewHistory: Array.isArray(parsed.interviewHistory) ? parsed.interviewHistory : [],
            seenStoryActs: Array.isArray(parsed.seenStoryActs) ? parsed.seenStoryActs : [],
            equippedSigilSkin: parsed.equippedSigilSkin || 'initiate',
            syntaxDrillsCleared: Array.isArray(parsed.syntaxDrillsCleared)
              ? parsed.syntaxDrillsCleared
              : [],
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
          patternStats: {},
          interviewHistory: [],
          seenStoryActs: [],
          syntaxDrillsCleared: [],
        }),
    }),
    {
      name: 'leetgame-save-v1',
    }
  )
);

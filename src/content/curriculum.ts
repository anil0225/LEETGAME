import { ActId, WorldDefinition, WorldId, WorldProgress } from '../types/game';
import { ACT0_AND_ACT1_WORLDS } from './act0AndAct1';
import { ACT2_WORLDS } from './act2';
import { ACT3_AND_ACT4_WORLDS } from './act3AndAct4';
import { FOG_GAUNTLETS } from './fogGauntlets';
import { BOUNTY_BOSSES_ACT1 } from './bountyBossesAct1';
import { BOUNTY_BOSSES_ACT2_TO_4 } from './bountyBossesAct2To4';
export { SYNTAX_CARDS, LANGUAGE_NUANCES, SYNTAX_DRILLS } from './syntaxAndNuances';

const BASE_WORLDS: WorldDefinition[] = [
  ...ACT0_AND_ACT1_WORLDS,
  FOG_GAUNTLETS[0],
  ...ACT2_WORLDS,
  FOG_GAUNTLETS[1],
  ...ACT3_AND_ACT4_WORLDS.filter((w) => w.act === 3),
  FOG_GAUNTLETS[2],
  ...ACT3_AND_ACT4_WORLDS.filter((w) => w.act === 4),
  FOG_GAUNTLETS[3],
];

export const ALL_WORLDS: WorldDefinition[] = BASE_WORLDS.map((w) => ({
  ...w,
  bountyBosses: BOUNTY_BOSSES_ACT1[w.id] || BOUNTY_BOSSES_ACT2_TO_4[w.id] || [],
}));

export const ALL_BOSS_ENTRIES = ALL_WORLDS.flatMap((w) => [
  { world: w, boss: w.boss, isBounty: false },
  ...(w.bountyBosses || []).map((b) => ({ world: w, boss: b, isBounty: true })),
]);

export const WORLD_MAP: Record<WorldId, WorldDefinition> = ALL_WORLDS.reduce(
  (acc, w) => {
    acc[w.id] = w;
    return acc;
  },
  {} as Record<WorldId, WorldDefinition>
);

export interface ActMeta {
  id: ActId;
  roman: string;
  title: string;
  subtitle: string;
  accent: string;
}

export const ACTS: ActMeta[] = [
  {
    id: 0,
    roman: 'ACT 0',
    title: 'Basics & Syntax Forge',
    subtitle: 'Optional Beginner Warmup • Big-O, Sentinels & Language Idioms',
    accent: 'amber',
  },
  {
    id: 1,
    roman: 'ACT I',
    title: 'Linear Foundations',
    subtitle: 'Hash Maps, Two Pointers, Sliding Window, Prefix Sums, Stacks, Binary Search → Fog Spire I',
    accent: 'cyan',
  },
  {
    id: 2,
    roman: 'ACT II',
    title: 'Pointers & Hierarchies',
    subtitle: 'Linked Lists, Binary Trees, Tries, Heaps & Priority Queues → Fog Spire II',
    accent: 'emerald',
  },
  {
    id: 3,
    roman: 'ACT III',
    title: 'Search Space & Graphs',
    subtitle: 'Backtracking, Grid BFS/DFS, Dijkstra & DSU, Greedy Frontier → Fog Spire III',
    accent: 'violet',
  },
  {
    id: 4,
    roman: 'ACT IV',
    title: 'Optimization & Mastery',
    subtitle: 'Dynamic Programming, Bit Manipulation & Masks → Final Fog Spire',
    accent: 'crimson',
  },
];

export function isWorldUnlocked(
  world: WorldDefinition,
  progress: Partial<Record<WorldId, WorldProgress>>
): boolean {
  if (world.prerequisites.length === 0) return true;
  return world.prerequisites.every((reqId) => Boolean(progress[reqId]?.stage3Cleared));
}

export function getNextRecommendedWorld(
  progress: Partial<Record<WorldId, WorldProgress>>
): WorldDefinition | undefined {
  return ALL_WORLDS.find(
    (w) => !progress[w.id]?.stage3Cleared && isWorldUnlocked(w, progress)
  );
}

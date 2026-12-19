import { ActId, BossDialogue, PillarCategory, SigilSkinId, WorldId, WorldProgress } from '../types/game';

export interface ActStoryChapter {
  act: ActId;
  chapterTitle: string;
  biomeName: string;
  bannerArt: string;
  speaker: 'aetheris' | 'bit';
  speakerName: string;
  speakerTitle: string;
  speakerPortrait: string;
  openingLines: string[];
  bitQuip: string;
  missionGoal: string;
}

export const ACT_STORIES: Record<ActId, ActStoryChapter> = {
  0: {
    act: 0,
    chapterTitle: 'Prologue — Awakening in the Cinder Forge',
    biomeName: 'The Cinder Forge',
    bannerArt: './art/act0-forge.jpg',
    speaker: 'aetheris',
    speakerName: 'Aetheris',
    speakerTitle: 'The Grand Architect',
    speakerPortrait: './art/companion-aetheris.jpg',
    openingLines: [
      'The Great Lattice has fractured. The Entropic Fog feeds on nested O(N²) loops, turning swift conduits into frozen stone.',
      'Before we ascend the Conduits, calibrate your Runesmith instincts here: single-pass state, sentinel bounds, and zero-penalty Python & JS syntax.',
    ],
    bitQuip: 'Hey! I’m Bit! Don’t sweat syntax traps—I’ll catch sneaky JS `.sort()` and Python `//` bugs and log them straight into your Cheat Codex!',
    missionGoal: 'Temper your single-pass instincts and shatter the Cinder Automaton.',
  },
  1: {
    act: 1,
    chapterTitle: 'Act I — The Linear Conduits',
    biomeName: 'The Linear Conduits',
    bannerArt: './art/act1-conduits.jpg',
    speaker: 'aetheris',
    speakerName: 'Aetheris',
    speakerTitle: 'The Grand Architect',
    speakerPortrait: './art/companion-aetheris.jpg',
    openingLines: [
      'Six fundamental laws govern every linear array and string: Hashing, Converging Pointers, Elastic Windows, Cumulative Prefixes, Monotonic Stacks, and Halving Search.',
      'Master them in the light—then step blind into Fog Spire I, where the Grimoire seals shut and only constraints reveal the truth.',
    ],
    bitQuip: 'Pro tip: Whenever N <= 10^5, brute force gets vaporized by Shield III. Look for O(N) or O(N log N)!',
    missionGoal: 'Restore the six Linear Conduits and defeat Mist Sovereign I.',
  },
  2: {
    act: 2,
    chapterTitle: 'Act II — The Branching Spires',
    biomeName: 'The Branching Spires',
    bannerArt: './art/act2-yggdrasil.jpg',
    speaker: 'aetheris',
    speakerName: 'Aetheris',
    speakerTitle: 'The Grand Architect',
    speakerPortrait: './art/companion-aetheris.jpg',
    openingLines: [
      'Flat rails give way to pointer chains, recursive canopies, prefix lexicons, and priority crucibles.',
      'Here you learn to think in subtrees, two-speed chases, and size-K heaps—culminating in the twenty-river convergence of Fog Spire II.',
    ],
    bitQuip: 'Remember: Python `heapq` is always a Min-Heap, and JS has no built-in heap—grab my 10-line idiom in the Syntax drawer anytime!',
    missionGoal: 'Reclaim the Yggdrasil Spires and break Mist Sovereign II.',
  },
  3: {
    act: 3,
    chapterTitle: 'Act III — The Storm Archipelago',
    biomeName: 'The Storm Archipelago',
    bannerArt: './art/act3-archipelago.jpg',
    speaker: 'aetheris',
    speakerName: 'Aetheris',
    speakerTitle: 'The Grand Architect',
    speakerPortrait: './art/companion-aetheris.jpg',
    openingLines: [
      'Beyond trees lie cyclic worlds: branching fate looms, flooding archipelagos, weighted lightning conduits, and greedy horizons.',
      'Beware illusions—know when a greedy leap dominates and when a hidden cycle demands Topological Order or Union-Find.',
    ],
    bitQuip: 'Never use `list.pop(0)` or `Array.shift()` inside BFS! Use `deque.popleft()` or a `head++` index pointer to keep O(1) dequeue!',
    missionGoal: 'Chart the Storm Archipelago and unravel Mist Sovereign III.',
  },
  4: {
    act: 4,
    chapterTitle: 'Act IV — The Chronos Singularity',
    biomeName: 'The Chronos Singularity',
    bannerArt: './art/act4-singularity.jpg',
    speaker: 'aetheris',
    speakerName: 'Aetheris',
    speakerTitle: 'The Grand Architect',
    speakerPortrait: './art/companion-aetheris.jpg',
    openingLines: [
      'You stand before the heart of the Entropic Fog: overlapping timelines and hardware-level bit symmetries.',
      'Define the state, compress the transition, cancel the pairs—and face The Grand Cipher with your Grimoire sealed to earn true Algorithmic Mastery.',
    ],
    bitQuip: 'Watch out for `[[0]*cols]*rows` in Python and `.fill(Array(cols))` in JS—shared-row mutation is the classic 2D DP ambush!',
    missionGoal: 'Conquer Dynamic Programming & Bitmasks, then shatter The Grand Cipher.',
  },
};

export const FOG_BOSS_PORTRAITS: Partial<Record<WorldId, string>> = {
  'fog-act-1': './art/boss-fog-1.jpg',
  'fog-act-2': './art/boss-fog-2.jpg',
  'fog-act-3': './art/boss-fog-3.jpg',
  'fog-act-4': './art/boss-fog-4.jpg',
};

export interface SigilSkinMeta {
  id: SigilSkinId;
  name: string;
  requirement: string;
  unlockCheck: (progress: Partial<Record<WorldId, WorldProgress>>) => boolean;
}

export const SIGIL_SKINS: SigilSkinMeta[] = [
  {
    id: 'initiate',
    name: 'Initiate Octahedron',
    requirement: 'Default Runesmith Sigil',
    unlockCheck: () => true,
  },
  {
    id: 'prism-weaver',
    name: 'Prism Weaver',
    requirement: 'Defeat Fog Spire I',
    unlockCheck: (p) => Boolean(p['fog-act-1']?.stage3Cleared),
  },
  {
    id: 'yggdrasil-crown',
    name: 'Yggdrasil Crown',
    requirement: 'Defeat Fog Spire II',
    unlockCheck: (p) => Boolean(p['fog-act-2']?.stage3Cleared),
  },
  {
    id: 'aether-torus',
    name: 'Aether Torus',
    requirement: 'Defeat Fog Spire III',
    unlockCheck: (p) => Boolean(p['fog-act-3']?.stage3Cleared),
  },
  {
    id: 'grand-cipher',
    name: 'Grand Cipher Halo',
    requirement: 'Defeat Final Fog Spire',
    unlockCheck: (p) => Boolean(p['fog-act-4']?.stage3Cleared),
  },
];

export function getPlayerTitle(
  progress: Partial<Record<WorldId, WorldProgress>>
): { title: string; tier: number; color: string } {
  if (progress['fog-act-4']?.stage3Cleared) {
    return { title: 'Grand Cipher Architect', tier: 5, color: 'text-amber-300' };
  }
  if (progress['fog-act-3']?.stage3Cleared) {
    return { title: 'Storm Graph Sovereign', tier: 4, color: 'text-violet-300' };
  }
  if (progress['fog-act-2']?.stage3Cleared) {
    return { title: 'Yggdrasil Treewarden', tier: 3, color: 'text-emerald-300' };
  }
  if (progress['fog-act-1']?.stage3Cleared) {
    return { title: 'Conduit Weaver', tier: 2, color: 'text-cyan-300' };
  }
  const cleared = Object.values(progress).filter((p) => p?.stage3Cleared).length;
  if (cleared >= 1) {
    return { title: 'Arcane Apprentice', tier: 1, color: 'text-sky-300' };
  }
  return { title: 'Runesmith Initiate', tier: 0, color: 'text-slate-300' };
}

export function getBossDialogue(worldId: WorldId, bossName: string, expectedTime: string): BossDialogue {
  const custom: Partial<Record<WorldId, BossDialogue>> = {
    'basics-forge': {
      onIntro: 'Show me a clean single pass, Initiate—no nested loops or zero-bound blunders!',
      onShieldCrack: 'Good instincts... now withstand my negative sentinels!',
      onDeflect: 'A flaw in your state! Watch out for empty inputs and all-negative streams.',
      onDefeat: 'Well forged. The Linear Conduits await your blade.',
    },
    'arrays-hashing': {
      onIntro: 'Twenty-five thousand unsorted shards! Will you scan forever, or index in O(1)?',
      onShieldCrack: 'Your hash table rings true... let us test your duplicate edge!',
      onDeflect: 'Careful! Checking index 0 as falsy or pairing an index with itself feeds my armor.',
      onDefeat: 'Complement found in a heartbeat. Take my Rune of Hashing.',
    },
    'sliding-window': {
      onIntro: 'Expand recklessly and my duplicate glyphs will collapse your window!',
      onShieldCrack: 'Smooth aperture control... beware the backward-jump "abba" trap!',
      onDeflect: 'Your left pointer slipped! Shrink cleanly without ever stepping backward.',
      onDefeat: 'Amortized O(N) perfection. The Prism shatters.',
    },
    'fog-act-1': {
      onIntro: 'No chapter titles here. No Grimoire. Only raw constraints—decode me or fall!',
      onShieldCrack: 'You saw through the mist... can your invariant survive all-negative storms?',
      onDeflect: 'The Fog blinds guesswork! Ask what a negative prefix does to your running sum.',
      onDefeat: 'Impressive... you truly understand Act I. The Branching Spires open before you.',
    },
    'fog-act-4': {
      onIntro: 'I am The Grand Cipher. Greedy illusions shatter against my arbitrary coins.',
      onShieldCrack: 'You rejected the greedy mirage... now endure 4,000 overlapping timelines!',
      onDeflect: 'Greedy failed, or your base case faltered! Build `dp[0..amount]` bottom-up.',
      onDefeat: 'The Entropic Fog lifts across all five realms. You have mastered the Lattice!',
    },
  };
  return (
    custom[worldId] || {
      onIntro: `I am ${bossName}. Only an optimal ${expectedTime} invariant can crack all three shields.`,
      onShieldCrack: 'A direct strike! Brace yourself for my remaining shields!',
      onDeflect: `Deflected! Inspect which shield held—edge cases or ${expectedTime} scale!`,
      onDefeat: `My shields crumble before your ${expectedTime} mastery. Claim the Rune!`,
    }
  );
}

export const WORLD_TO_PILLAR: Record<WorldId, PillarCategory> = {
  'basics-forge': 'hashing-prefix',
  'arrays-hashing': 'hashing-prefix',
  'prefix-intervals': 'hashing-prefix',
  'two-pointers': 'pointers-window',
  'sliding-window': 'pointers-window',
  'stacks-monotonic': 'stacks',
  'binary-search': 'binary-search',
  'fog-act-1': 'pointers-window',
  'linked-lists': 'trees-lists-tries',
  'trees': 'trees-lists-tries',
  'tries': 'trees-lists-tries',
  'heaps': 'heaps',
  'fog-act-2': 'heaps',
  'backtracking': 'graphs-backtracking',
  'graphs': 'graphs-backtracking',
  'shortest-paths': 'graphs-backtracking',
  'fog-act-3': 'graphs-backtracking',
  'greedy': 'dp-greedy-bits',
  'dp-1d-2d': 'dp-greedy-bits',
  'bits-adv-dp': 'dp-greedy-bits',
  'fog-act-4': 'dp-greedy-bits',
};

export const PILLAR_META: { id: PillarCategory; label: string; shortLabel: string; targetWorldId: WorldId }[] = [
  { id: 'hashing-prefix', label: 'Hashing & Prefix', shortLabel: 'Hash/Prefix', targetWorldId: 'arrays-hashing' },
  { id: 'pointers-window', label: 'Pointers & Window', shortLabel: '2-Ptr/Win', targetWorldId: 'sliding-window' },
  { id: 'stacks', label: 'Monotonic Stacks', shortLabel: 'Stacks', targetWorldId: 'stacks-monotonic' },
  { id: 'binary-search', label: 'Binary Search', shortLabel: 'BinSearch', targetWorldId: 'binary-search' },
  { id: 'trees-lists-tries', label: 'Lists, Trees & Tries', shortLabel: 'Trees/Tries', targetWorldId: 'trees' },
  { id: 'heaps', label: 'Heaps & Top-K', shortLabel: 'Heaps', targetWorldId: 'heaps' },
  { id: 'graphs-backtracking', label: 'Graphs & Search', shortLabel: 'Graphs', targetWorldId: 'graphs' },
  { id: 'dp-greedy-bits', label: 'DP, Greedy & Bits', shortLabel: 'DP/Greedy', targetWorldId: 'dp-1d-2d' },
];

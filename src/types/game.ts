export type Language = 'python' | 'javascript';

export type ActId = 0 | 1 | 2 | 3 | 4;

export type VisualEngineType =
  | 'linear-rail'
  | 'container-tray'
  | 'node-board'
  | 'graph-grid'
  | 'decision-tree'
  | 'dp-table';

export type WorldId =
  | 'basics-forge'
  | 'arrays-hashing'
  | 'two-pointers'
  | 'sliding-window'
  | 'prefix-intervals'
  | 'stacks-monotonic'
  | 'binary-search'
  | 'linked-lists'
  | 'trees'
  | 'tries'
  | 'heaps'
  | 'backtracking'
  | 'graphs'
  | 'shortest-paths'
  | 'greedy'
  | 'dp-1d-2d'
  | 'bits-adv-dp'
  | 'fog-act-1'
  | 'fog-act-2'
  | 'fog-act-3'
  | 'fog-act-4';

export type StageKey = 'stage1' | 'stage2' | 'stage3';

export type SigilSkinId =
  | 'initiate'
  | 'prism-weaver'
  | 'yggdrasil-crown'
  | 'aether-torus'
  | 'grand-cipher';

export type PillarCategory =
  | 'hashing-prefix'
  | 'pointers-window'
  | 'stacks'
  | 'binary-search'
  | 'trees-lists-tries'
  | 'heaps'
  | 'graphs-backtracking'
  | 'dp-greedy-bits';

export interface VisualSyncState {
  activeIndices?: number[];
  windowRange?: [number, number] | null;
  highlightMode?: 'neutral' | 'good' | 'error' | 'solved';
  stackDepth?: number;
  stepPulse?: number;
}

export interface LinearRailConfig {
  engine: 'linear-rail';
  mode:
    | 'basics-lookup'
    | 'hash-complement'
    | 'two-pointers-sum'
    | 'sliding-window-sum'
    | 'prefix-range'
    | 'binary-search'
    | 'greedy-jump'
    | 'bit-xor';
  title: string;
  objective: string;
  invariantHint: string;
  array: number[];
  target: number;
  auxData?: {
    intervals?: [number, number][];
  };
  parSteps: number;
}

export interface ContainerTrayConfig {
  engine: 'container-tray';
  mode: 'monotonic-next-greater' | 'heap-kth-largest';
  title: string;
  objective: string;
  invariantHint: string;
  stream: number[];
  k?: number;
  parSteps: number;
}

export interface NodeBoardNode {
  id: string;
  label: string;
  x: number;
  y: number;
  next?: string | null;
  left?: string | null;
  right?: string | null;
  children?: string[];
  isEnd?: boolean;
}

export interface NodeBoardConfig {
  engine: 'node-board';
  mode: 'linked-list-cycle' | 'tree-dfs-order' | 'trie-insert-search';
  title: string;
  objective: string;
  invariantHint: string;
  nodes: NodeBoardNode[];
  startId: string;
  targetWord?: string;
  expectedSequence?: string[];
  parSteps: number;
}

export interface GraphGridConfig {
  engine: 'graph-grid';
  mode: 'grid-bfs' | 'dijkstra-weighted';
  title: string;
  objective: string;
  invariantHint: string;
  grid?: {
    rows: number;
    cols: number;
    walls: [number, number][];
    start: [number, number];
    goal: [number, number];
  };
  weightedGraph?: {
    nodes: { id: string; x: number; y: number }[];
    edges: { from: string; to: string; weight: number }[];
    start: string;
    goal: string;
  };
  parSteps: number;
}

export interface DecisionTreeNode {
  id: string;
  label: string;
  path: number[];
  sum: number;
  isValidGoal: boolean;
  isPrunable: boolean;
  children: string[];
}

export interface DecisionTreeConfig {
  engine: 'decision-tree';
  mode: 'subset-target';
  title: string;
  objective: string;
  invariantHint: string;
  candidates: number[];
  target: number;
  parSteps: number;
}

export interface DPTableConfig {
  engine: 'dp-table';
  mode: 'dp-1d-robber' | 'dp-2d-paths' | 'dp-2d-lcs';
  title: string;
  objective: string;
  invariantHint: string;
  values?: number[];
  rows?: number;
  cols?: number;
  blocked?: [number, number][];
  strA?: string;
  strB?: string;
  parSteps: number;
}

export type VisualPuzzleConfig =
  | LinearRailConfig
  | ContainerTrayConfig
  | NodeBoardConfig
  | GraphGridConfig
  | DecisionTreeConfig
  | DPTableConfig;

export interface DiagnosisScenario {
  id: string;
  title: string;
  problemSummary: string;
  constraints: string[];
  example: string;
  patternOptions: string[];
  correctPattern: string;
  invariantOptions: string[];
  correctInvariant: string;
  complexityOptions: string[];
  correctComplexity: string;
  signalBreakdown: string;
}

export interface BossTestCase {
  id: string;
  name: string;
  args: unknown[];
  expected: unknown;
  comparator?: 'deepEqual' | 'unorderedArray' | 'unorderedNestedArrays' | 'floatClose';
}

export interface ScaleTestSpec {
  id: string;
  name: string;
  description: string;
  generator: string;
  n: number;
  timeLimitMs: number;
}

export interface OracleHintTiers {
  tier1Signal: string;
  tier2Invariant: string;
  tier3Skeleton: {
    python: string;
    javascript: string;
  };
  tier4Walkthrough: string;
}

export interface BossDialogue {
  onIntro: string;
  onShieldCrack: string;
  onDeflect: string;
  onDefeat: string;
}

export interface BossEncounter {
  id: string;
  bossName: string;
  bossTitle: string;
  lore: string;
  problemTitle: string;
  difficulty: 'Beginner' | 'Easy' | 'Medium' | 'Hard';
  statement: string;
  constraints: string[];
  examples: { input: string; output: string; explanation?: string }[];
  functionName: string;
  starterCode: {
    python: string;
    javascript: string;
  };
  referenceSolution: {
    python: string;
    javascript: string;
  };
  expectedComplexity: {
    time: string;
    space: string;
  };
  shield1: BossTestCase[];
  shield2: BossTestCase[];
  shield3: ScaleTestSpec[];
  oracleHints: OracleHintTiers;
  relevantSyntaxIds: string[];
  worldNuanceIds: string[];
  dialogue?: BossDialogue;
}

export interface GrimoireCard {
  patternName: string;
  tagline: string;
  triggerSignals: string[];
  coreInvariant: string;
  complexity: {
    time: string;
    space: string;
  };
  template: {
    python: string;
    javascript: string;
  };
  pitfalls: string[];
}

export interface WorldDefinition {
  id: WorldId;
  act: ActId;
  name: string;
  subtitle: string;
  icon: string;
  isFogGauntlet?: boolean;
  isOptionalPrologue?: boolean;
  prerequisites: WorldId[];
  mapPos: { x: number; y: number };
  accentColor: 'cyan' | 'amber' | 'emerald' | 'violet' | 'crimson';
  visualPuzzle?: VisualPuzzleConfig;
  diagnosisScenarios: DiagnosisScenario[];
  boss: BossEncounter;
  bountyBosses?: BossEncounter[];
  grimoire: GrimoireCard;
}

export interface SyntaxCard {
  id: string;
  category:
    | 'Foundations'
    | 'Hash & Sets'
    | 'Pointers & Slices'
    | 'Stacks & Queues'
    | 'Heaps'
    | 'Sorting'
    | 'Trees & Graphs'
    | 'DP & Math'
    | 'Bits';
  title: string;
  summary: string;
  python: {
    code: string;
    note: string;
  };
  javascript: {
    code: string;
    note: string;
  };
}

export interface LanguageNuance {
  id: string;
  language: 'python' | 'javascript' | 'both';
  category: string;
  title: string;
  worldId: WorldId;
  trapCode: string;
  safeCode: string;
  explanation: string;
  detectRegex?: string;
  detectFlags?: string;
}

export interface SyntaxDrillItem {
  id: string;
  language: Language;
  category: string;
  prompt: string;
  buggyOrBlank: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ComplexitySamplePoint {
  n: number;
  durationMs: number;
}

export interface ComplexityProfile {
  samples: ComplexitySamplePoint[];
  estimatedClass: string;
  growthRatio: number;
}

export interface CustomCaseResult {
  ok: boolean;
  userOutput?: string;
  oracleOutput?: string;
  matchesOracle: boolean;
  durationMs: number;
  stdout: string[];
  error?: string;
}

export interface ShieldCaseResult {
  id: string;
  name: string;
  passed: boolean;
  durationMs: number;
  expected?: string;
  actual?: string;
  error?: string;
}

export interface ShieldResult {
  shield: 1 | 2 | 3;
  label: string;
  passed: boolean;
  cases: ShieldCaseResult[];
  totalMs: number;
}

export interface BossRunResult {
  allPassed: boolean;
  shields: [ShieldResult, ShieldResult, ShieldResult];
  stdout: string[];
  fatalError?: string;
  detectedNuanceIds: string[];
  complexityProfile?: ComplexityProfile;
}

export interface WorldProgress {
  stage1Cleared: boolean;
  stage2Cleared: boolean;
  stage3Cleared: boolean;
  stars: number;
  highestHintUsed: number;
  needsReforgeRetry: boolean;
  usedBossSkip: boolean;
  lastPracticedAt: number | null;
  stabilityDays: number;
  reviewCount: number;
  bountyStars?: Record<string, number>;
}

export interface PatternTelemetry {
  attempts: number;
  passes: number;
  edgeFails: number;
  scaleFails: number;
  blitzHits: number;
  blitzMisses: number;
}

export interface InterviewRecord {
  id: string;
  date: string;
  track: 'warmup' | 'standard' | 'senior';
  verdict: 'Strong Hire' | 'Hire' | 'Lean Hire' | 'Needs Practice';
  score: number;
  solvedCount: number;
  totalProblems: number;
  durationSec: number;
  strictMode: boolean;
}

export interface PlayerSaveData {
  version: number;
  preferredLanguage: Language;
  soundEnabled: boolean;
  xp: number;
  streakDays: number;
  lastActiveDate: string | null;
  worldProgress: Partial<Record<WorldId, WorldProgress>>;
  discoveredNuances: string[];
  userNotes: Record<string, string>;
  savedCode: Record<string, { python?: string; javascript?: string }>;
  simulatedDaysOffset: number;
  blitzHighScore?: number;
  blitzBestStreak?: number;
  dailyBlitzScores?: Record<
    string,
    { score: number; streak: number; outcomes: ('hit' | 'miss')[] }
  >;
  // v2 Deep Mastery + Story & Cosmetics (all optional for full v1 save compatibility)
  patternStats?: Partial<Record<PillarCategory, PatternTelemetry>>;
  interviewHistory?: InterviewRecord[];
  seenStoryActs?: ActId[];
  equippedSigilSkin?: SigilSkinId;
  syntaxDrillsCleared?: string[];
  fxQuality?: 'ultra' | 'lite';
  onboardingDismissed?: boolean;
  spotlightTourCompleted?: boolean;
  bossQuickStartDismissed?: boolean;
  starterTrack?: 'beginner' | 'patterns' | 'interview';
}

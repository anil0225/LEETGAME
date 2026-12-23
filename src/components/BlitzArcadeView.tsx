import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Check,
  Flame,
  Heart,
  Link2,
  Play,
  RotateCcw,
  Share2,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { PillarCategory } from '../types/game';
import { sfx } from '../lib/audio';
import {
  BlitzChallenge,
  buildBlitzChallengeUrl,
  generateSeededSequence,
  getDailyBlitzNumber,
  getUtcDateKey,
} from '../lib/dailySeed';
import {
  buildLinkedInShareUrl,
  buildXShareUrl,
  formatDailyBlitzShareText,
} from '../lib/shareCards';
import { createArcanePipeline, neonCoreMat } from './three/arcanePipeline';
import { buildBitFamiliar, buildBlitzDrone, buildRunesmithHero } from './three/arcaneSculptures';

const CANNON_TO_PILLAR: Record<CannonId, PillarCategory> = {
  'hash-prefix': 'hashing-prefix',
  'pointers-window': 'pointers-window',
  stack: 'stacks',
  'binary-search': 'binary-search',
  heap: 'heaps',
  graph: 'graphs-backtracking',
  backtracking: 'graphs-backtracking',
  'dp-greedy-bits': 'dp-greedy-bits',
};

type CannonId =
  | 'hash-prefix'
  | 'pointers-window'
  | 'stack'
  | 'binary-search'
  | 'heap'
  | 'graph'
  | 'backtracking'
  | 'dp-greedy-bits';

interface CannonDef {
  id: CannonId;
  keyNum: string;
  label: string;
  sub: string;
  color: string;
  hex: number;
}

const CANNONS: CannonDef[] = [
  { id: 'hash-prefix', keyNum: '1', label: 'Hash / Prefix', sub: 'Complements & Neg Sums', color: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25', hex: 0x22d3ee },
  { id: 'pointers-window', keyNum: '2', label: '2-Ptr / Window', sub: 'Sorted Pairs & Substrings', color: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25', hex: 0x10b981 },
  { id: 'stack', keyNum: '3', label: 'Stack / Mono', sub: 'Next Greater & Nesting', color: 'border-sky-400/50 bg-sky-500/15 text-sky-100 hover:bg-sky-500/25', hex: 0x38bdf8 },
  { id: 'binary-search', keyNum: '4', label: 'Binary Search', sub: 'Sorted & Min-Max Rate', color: 'border-amber-400/50 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25', hex: 0xf59e0b },
  { id: 'heap', keyNum: '5', label: 'Heap / Top-K', sub: 'Kth Largest & Merge K', color: 'border-orange-400/50 bg-orange-500/15 text-orange-100 hover:bg-orange-500/25', hex: 0xf97316 },
  { id: 'graph', keyNum: '6', label: 'Graph / Tree', sub: 'BFS, DFS, Dijkstra, Topo', color: 'border-indigo-400/50 bg-indigo-500/15 text-indigo-100 hover:bg-indigo-500/25', hex: 0x818cf8 },
  { id: 'backtracking', keyNum: '7', label: 'Backtracking', sub: 'All Subsets / N <= 20', color: 'border-violet-400/50 bg-violet-500/15 text-violet-100 hover:bg-violet-500/25', hex: 0xa78bfa },
  { id: 'dp-greedy-bits', keyNum: '8', label: 'DP / Greedy / XOR', sub: 'Coins, Robber, Jumps, Bits', color: 'border-rose-400/50 bg-rose-500/15 text-rose-100 hover:bg-rose-500/25', hex: 0xf43f5e },
];

interface BlitzPrompt {
  prompt: string;
  constraint: string;
  answer: CannonId;
  why: string;
}

const BLITZ_DECK: BlitzPrompt[] = [
  { prompt: 'Unsorted array: return indices of two numbers summing to target', constraint: 'N <= 10^5 • Unsorted', answer: 'hash-prefix', why: 'O(1) complement lookup via Hash Map.' },
  { prompt: 'Count contiguous subarrays summing to K (contains NEGATIVE numbers!)', constraint: 'N <= 2*10^4 • -1000 <= x <= 1000', answer: 'hash-prefix', why: 'Negative numbers break Sliding Window; use Prefix Sum + Frequency Map.' },
  { prompt: 'Group an array of strings so all anagrams share a bucket', constraint: 'N <= 10^4 • lowercase letters', answer: 'hash-prefix', why: 'Canonical frequency-tuple key in a Hash Map.' },
  { prompt: 'Longest consecutive integer sequence in an unsorted array in O(N)', constraint: 'N <= 10^5 • No sorting!', answer: 'hash-prefix', why: 'Hash Set start-of-sequence detection (`x - 1 not in set`).' },
  { prompt: 'Longest contiguous substring with NO repeating characters', constraint: 'N <= 5*10^4 • ASCII', answer: 'pointers-window', why: 'Monotonic contiguous window -> Variable Sliding Window.' },
  { prompt: 'Container With Most Water: two lines maximizing trapped area', constraint: 'N <= 10^5 • O(1) space', answer: 'pointers-window', why: 'Converging Two Pointers advancing the shorter wall.' },
  { prompt: 'Shortest substring of S containing every character of T', constraint: 'N, M <= 10^5', answer: 'pointers-window', why: 'Expand R until valid, shrink L while valid -> Sliding Window.' },
  { prompt: 'Find all unique triplets summing to 0 in O(N²)', constraint: 'N <= 3000', answer: 'pointers-window', why: 'Sort + anchor + opposite-end Two Pointers.' },
  { prompt: 'For each day, days until a strictly warmer temperature', constraint: 'N <= 10^5', answer: 'stack', why: 'Next Greater Element -> Monotonic Decreasing Stack.' },
  { prompt: 'Largest rectangular area inside a bar histogram', constraint: 'N <= 10^5', answer: 'stack', why: 'Nearest shorter left/right bounds -> Monotonic Increasing Stack.' },
  { prompt: 'Verify nested brackets `()[]{}` are validly balanced', constraint: 'N <= 10^4', answer: 'stack', why: 'Last-opened-first-closed structure -> LIFO Stack.' },
  { prompt: 'Minimum eating speed K to finish all piles within H hours', constraint: 'piles[i] <= 10^9 • Monotonic', answer: 'binary-search', why: 'Minimize feasible rate over monotonic domain -> Binary Search on Answer.' },
  { prompt: 'Search target in a rotated sorted array in O(log N)', constraint: 'N <= 10^5 • O(log N)', answer: 'binary-search', why: 'One half is always sorted -> Modified Binary Search.' },
  { prompt: 'Minimum ship capacity to deliver packages in order within D days', constraint: 'Total weight <= 10^7', answer: 'binary-search', why: 'Feasible(cap) is FFFFTTTT -> Binary Search on Answer.' },
  { prompt: 'Maintain Kth largest element dynamically on an infinite stream', constraint: 'Up to 10^5 inserts', answer: 'heap', why: 'Size-K Min-Heap exposes Kth largest at root in O(log K).' },
  { prompt: 'Merge K individually sorted arrays into one sorted list in O(N log K)', constraint: 'K <= 500 • N <= 10^5', answer: 'heap', why: 'Size-K Min-Heap tracking the K active stream heads.' },
  { prompt: 'Find live running Median after every incoming number', constraint: '5*10^4 calls • O(log N)', answer: 'heap', why: 'Two balanced Heaps (Max-Heap left + Min-Heap right).' },
  { prompt: 'Count 4-connected land islands in a 2D binary grid', constraint: '300 x 300 grid', answer: 'graph', why: 'Connected components flood-fill via Grid BFS/DFS.' },
  { prompt: 'Shortest path in a directed graph with non-negative edge weights', constraint: 'V <= 5000 • w >= 0', answer: 'graph', why: 'Weighted non-negative shortest path -> Dijkstra Min-Heap.' },
  { prompt: 'Can all courses be completed given directed prerequisites?', constraint: 'V, E <= 10^5', answer: 'graph', why: 'Directed cycle detection -> Kahn Topological Sort.' },
  { prompt: 'Diameter (longest path in edges) between any two binary tree nodes', constraint: 'N <= 10^4', answer: 'graph', why: 'Single-pass Post-Order Tree DFS returning subtree height.' },
  { prompt: 'Return ALL unique combinations summing to target (reuse allowed)', constraint: 'N <= 20 • Return ALL', answer: 'backtracking', why: 'Small N + enumerate all valid solutions -> Backtracking DFS.' },
  { prompt: 'Place N queens on an N×N board with no row/col/diag attacks', constraint: '1 <= N <= 9', answer: 'backtracking', why: 'Row-by-row Backtracking with O(1) diagonal conflict sets.' },
  { prompt: 'Return all unique subsets of an array containing duplicates', constraint: 'N <= 10', answer: 'backtracking', why: 'Sort + Backtracking level-duplicate pruning.' },
  { prompt: 'Minimum coins to make amount=6 with arbitrary coins [1, 3, 4]', constraint: 'amount <= 10^4 • Greedy FAILS', answer: 'dp-greedy-bits', why: 'Arbitrary coins lack greedy property -> Unbounded Knapsack DP.' },
  { prompt: 'Maximum gold from non-adjacent vaults along a corridor', constraint: 'N <= 10^5', answer: 'dp-greedy-bits', why: '1D DP `cur = max(prev1, prev2 + x)` in O(1) space.' },
  { prompt: 'Minimum jumps to reach the last index from index 0', constraint: 'N <= 10^4', answer: 'dp-greedy-bits', why: 'O(N) Greedy layer frontier expansion.' },
  { prompt: 'Every integer appears twice except ONE — find it in O(1) space', constraint: 'N <= 10^5 • O(1) space', answer: 'dp-greedy-bits', why: 'Pair cancellation `x ^ x == 0` -> Bitwise XOR.' },
];

interface Props {
  initialChallenge?: BlitzChallenge | null;
  onClearChallenge?: () => void;
}

export const BlitzArcadeView: React.FC<Props> = ({ initialChallenge, onClearChallenge }) => {
  const {
    soundEnabled,
    blitzHighScore = 0,
    blitzBestStreak = 0,
    dailyBlitzScores = {},
    equippedSigilSkin = 'initiate',
    fxQuality = 'ultra',
    recordBlitzRun,
    recordPatternTelemetry,
  } = useGameStore();
  const mountRef = useRef<HTMLDivElement | null>(null);

  const todayDateKey = useMemo(() => getUtcDateKey(), []);
  const [mode, setMode] = useState<'daily' | 'practice'>('daily');
  const activeDateKey = initialChallenge?.dateKey || todayDateKey;
  const activeBlitzNumber = getDailyBlitzNumber(activeDateKey);
  const dailySequence = useMemo(
    () => generateSeededSequence(BLITZ_DECK, activeDateKey, 80),
    [activeDateKey]
  );
  const dailyBest = dailyBlitzScores[activeDateKey];

  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [timeLeft, setTimeLeft] = useState(60);
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [outcomes, setOutcomes] = useState<('hit' | 'miss')[]>([]);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [copiedScoreCard, setCopiedScoreCard] = useState(false);
  const waveIdxRef = useRef(0);
  const outcomesRef = useRef<('hit' | 'miss')[]>([]);

  const [current, setCurrent] = useState<BlitzPrompt>(() => dailySequence[0] || BLITZ_DECK[0]);
  const [banner, setBanner] = useState<{ text: string; ok: boolean } | null>(null);
  const [summary, setSummary] = useState<{ xpEarned: number; isNewRecord: boolean } | null>(null);

  // Refs shared with 60fps 3D Arcade Canvas
  const fxRef = useRef({
    meteorZ: -12,
    meteorSpeed: 0.055,
    meteorColor: 0xf59e0b,
    playing: false,
    shake: 0,
    blastBurst: 0,
    blastColor: 0x22d3ee,
    hitFlash: 0,
  });

  const pickNextPrompt = useCallback(
    (prevPrompt?: string, forceMode?: 'daily' | 'practice') => {
      const effectiveMode = forceMode ?? mode;
      let next: BlitzPrompt;
      if (effectiveMode === 'daily') {
        const idx = waveIdxRef.current % dailySequence.length;
        waveIdxRef.current += 1;
        next = dailySequence[idx] || BLITZ_DECK[0];
      } else {
        const pool = BLITZ_DECK.filter((p) => p.prompt !== prevPrompt);
        next = pool[Math.floor(Math.random() * pool.length)];
      }
      setCurrent(next);
      fxRef.current.meteorZ = -13;
      const cannon = CANNONS.find((c) => c.id === next.answer);
      fxRef.current.meteorColor = cannon?.hex ?? 0xf59e0b;
    },
    [mode, dailySequence]
  );

  const endGame = useCallback(
    (finalScore: number, finalMaxStreak: number) => {
      setPhase('over');
      fxRef.current.playing = false;
      const res = recordBlitzRun(
        finalScore,
        finalMaxStreak,
        mode === 'daily' ? { dateKey: activeDateKey, outcomes: outcomesRef.current } : undefined
      );
      setSummary(res);
      sfx.victory(soundEnabled);
    },
    [recordBlitzRun, soundEnabled, mode, activeDateKey]
  );

  const startGame = (overrideMode?: 'daily' | 'practice') => {
    const targetMode = overrideMode ?? mode;
    if (overrideMode) setMode(overrideMode);
    sfx.laserCast(soundEnabled);
    waveIdxRef.current = 0;
    outcomesRef.current = [];
    setOutcomes([]);
    setCopiedChallenge(false);
    setCopiedScoreCard(false);
    setPhase('playing');
    setTimeLeft(60);
    setHearts(3);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setBanner(null);
    setSummary(null);
    fxRef.current.playing = true;
    fxRef.current.meteorSpeed = 0.052;
    pickNextPrompt(undefined, targetMode);
  };

  const blitzShareText = formatDailyBlitzShareText({
    blitzNumber: activeBlitzNumber,
    dateKey: activeDateKey,
    score,
    maxStreak,
    heartsLeft: hearts,
    outcomes,
    isDaily: mode === 'daily',
  });

  const handleCopyScoreCard = async () => {
    try {
      await navigator.clipboard.writeText(blitzShareText);
      sfx.victory(soundEnabled);
      setCopiedScoreCard(true);
      window.setTimeout(() => setCopiedScoreCard(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleCopyChallengeLink = async () => {
    const url = buildBlitzChallengeUrl(activeDateKey, score || dailyBest?.score || 0);
    try {
      await navigator.clipboard.writeText(url);
      sfx.victory(soundEnabled);
      setCopiedChallenge(true);
      window.setTimeout(() => setCopiedChallenge(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  // Timer countdown
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      endGame(score, maxStreak);
    }
  }, [phase, timeLeft, score, maxStreak, endGame]);

  const fireCannon = useCallback(
    (cannonId: CannonId) => {
      if (phase !== 'playing') return;
      const cannon = CANNONS.find((c) => c.id === cannonId)!;

      if (cannonId === current.answer) {
        const nextStreak = streak + 1;
        const nextMax = Math.max(maxStreak, nextStreak);
        const mult = nextStreak >= 8 ? 3 : nextStreak >= 4 ? 2 : nextStreak >= 2 ? 1.5 : 1;
        const speedBonus = Math.max(0, Math.round((-fxRef.current.meteorZ / 13) * 50));
        const pts = Math.round((100 + speedBonus) * mult);

        setStreak(nextStreak);
        setMaxStreak(nextMax);
        setScore((s) => s + pts);
        outcomesRef.current = [...outcomesRef.current, 'hit'];
        setOutcomes(outcomesRef.current);
        setBanner({ text: `BLASTED! +${pts} (${mult}x) — ${current.why}`, ok: true });
        recordPatternTelemetry(CANNON_TO_PILLAR[current.answer], { blitzHits: 1 });

        fxRef.current.blastBurst = 1;
        fxRef.current.blastColor = cannon.hex;
        fxRef.current.shake = 0.25;
        fxRef.current.meteorSpeed = Math.min(0.11, 0.052 + nextStreak * 0.004);
        sfx.comboUp(soundEnabled, nextStreak);
        pickNextPrompt(current.prompt);
      } else {
        const nextHearts = hearts - 1;
        setStreak(0);
        setHearts(nextHearts);
        outcomesRef.current = [...outcomesRef.current, 'miss'];
        setOutcomes(outcomesRef.current);
        const rightLabel = CANNONS.find((c) => c.id === current.answer)?.label;
        setBanner({
          text: `MISSED! Needed [${rightLabel}] — ${current.why}`,
          ok: false,
        });
        recordPatternTelemetry(CANNON_TO_PILLAR[current.answer], { blitzMisses: 1 });
        fxRef.current.hitFlash = 1;
        fxRef.current.shake = 0.4;
        sfx.error(soundEnabled);
        if (nextHearts <= 0) {
          endGame(score, maxStreak);
        } else {
          pickNextPrompt(current.prompt);
        }
      }
    },
    [phase, current, streak, maxStreak, hearts, score, soundEnabled, pickNextPrompt, endGame]
  );

  // Keyboard shortcuts 1..8
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'playing') return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < CANNONS.length) {
        e.preventDefault();
        fireCannon(CANNONS[idx].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, fireCannon]);

  // Meteor impact check callback via ref
  const onMeteorImpactRef = useRef<() => void>(() => {});
  onMeteorImpactRef.current = () => {
    if (phase !== 'playing') return;
    const nextHearts = hearts - 1;
    setStreak(0);
    setHearts(nextHearts);
    outcomesRef.current = [...outcomesRef.current, 'miss'];
    setOutcomes(outcomesRef.current);
    const rightLabel = CANNONS.find((c) => c.id === current.answer)?.label;
    setBanner({ text: `CORE IMPACT! Answer was [${rightLabel}] — ${current.why}`, ok: false });
    fxRef.current.hitFlash = 1;
    fxRef.current.shake = 0.5;
    sfx.explosion(soundEnabled);
    if (nextHearts <= 0) {
      endGame(score, maxStreak);
    } else {
      pickNextPrompt(current.prompt);
    }
  };

  // 3D Three.js Space-Defense Canvas (Upgraded with Bloom, Runesmith + Bit & Hostile Sculpted Drones)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const pipe = createArcanePipeline(container, {
      fov: 50,
      fxQuality,
      bloomStrength: 0.35,
      bloomRadius: 0.38,
      bloomThreshold: 0.74,
      fogDensity: 0.04,
    });
    if (!pipe) return;

    const { scene, camera } = pipe;
    camera.position.set(0, 2.7, 7.6);
    camera.lookAt(0, 0.3, -4);

    scene.add(new THREE.AmbientLight(0x88bbee, 0.6));
    const coreLight = new THREE.PointLight(0x22d3ee, 40, 32);
    coreLight.position.set(0, 2.5, 4.5);
    scene.add(coreLight);

    // Hyper-tunnel starfield rushing toward player
    const starCount = 280;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 28;
      starPos[i * 3 + 1] = (Math.random() - 0.3) * 14;
      starPos[i * 3 + 2] = -Math.random() * 34 + 6;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.12, transparent: true, opacity: 0.8 })
    );
    scene.add(stars);

    const grid = new THREE.GridHelper(32, 32, 0x164e63, 0x0b1526);
    grid.position.set(0, -1.65, -6);
    scene.add(grid);

    // Player Articulated Runesmith Guardian + Orbiting Bit Familiar (facing downrange -Z)
    const heroRig = buildRunesmithHero(equippedSigilSkin);
    heroRig.group.position.set(0, -0.55, 3.2);
    heroRig.group.rotation.y = Math.PI / 2;
    heroRig.group.scale.setScalar(0.95);
    scene.add(heroRig.group);

    const bitRig = buildBitFamiliar();
    bitRig.group.position.set(1.15, 0.35, 3.0);
    scene.add(bitRig.group);

    // Incoming Hostile Sculpted Interceptor Drone
    const { group: drone, coreMat: droneCoreMat } = buildBlitzDrone(0xf59e0b);
    drone.position.set(0, 0.35, -13);
    scene.add(drone);

    // Radiant Laser Beam + Bloom Shards
    const laserMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0 });
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 13, 8), laserMat);
    laser.rotation.x = Math.PI / 2;
    laser.position.set(0, 0.15, -3);
    scene.add(laser);

    const shards: { m: THREE.Mesh; v: THREE.Vector3; life: number }[] = [];
    const shardGeo = new THREE.OctahedronGeometry(0.16, 0);

    const spawnExplosion = (z: number, colorHex: number) => {
      for (let i = 0; i < 48; i++) {
        const mat = neonCoreMat(colorHex, 2.2);
        mat.transparent = true;
        const m = new THREE.Mesh(shardGeo, mat);
        m.position.set(0, 0.35, z);
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .normalize()
          .multiplyScalar(0.15 + Math.random() * 0.24);
        scene.add(m);
        shards.push({ m, v, life: 0 });
      }
    };

    const onResize = () => {
      if (!container) return;
      pipe.resize(container.clientWidth || 900, container.clientHeight || 280);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const fx = fxRef.current;

      const posAttr = starGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < starCount; i++) {
        let z = posAttr.getZ(i) + (fx.playing ? 0.24 : 0.06);
        if (z > 6) z = -28;
        posAttr.setZ(i, z);
      }
      posAttr.needsUpdate = true;

      heroRig.update(t, { casting: laserMat.opacity > 0.2 });
      heroRig.group.position.y = -0.55 + Math.sin(t * 2.2) * 0.1;
      bitRig.update(t, { casting: laserMat.opacity > 0.2 });
      bitRig.group.position.set(1.15 + Math.cos(t * 2.5) * 0.2, 0.35 + Math.sin(t * 3.2) * 0.18, 3.0);

      if (fx.hitFlash > 0) {
        fx.hitFlash = Math.max(0, fx.hitFlash - 0.05);
        coreLight.color.setHex(fx.hitFlash > 0.1 ? 0xf43f5e : 0x22d3ee);
      } else {
        coreLight.color.setHex(0x22d3ee);
      }

      if (fx.blastBurst > 0) {
        spawnExplosion(drone.position.z, fx.blastColor);
        laserMat.color.setHex(fx.blastColor);
        laserMat.opacity = 0.95;
        fx.blastBurst = 0;
      }
      if (laserMat.opacity > 0) {
        laserMat.opacity = Math.max(0, laserMat.opacity - 0.08);
      }

      drone.visible = fx.playing;
      if (fx.playing) {
        fx.meteorZ += fx.meteorSpeed;
        drone.position.set(Math.sin(t * 2.6) * 0.45, 0.38 + Math.cos(t * 3.1) * 0.18, fx.meteorZ);
        drone.rotation.z = Math.sin(t * 2.6) * 0.25;
        droneCoreMat.color.setHex(fx.meteorColor);
        droneCoreMat.emissive.setHex(fx.meteorColor);
        if (fx.meteorZ >= 2.2) {
          fx.meteorZ = -13;
          onMeteorImpactRef.current();
        }
      }

      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.life++;
        s.m.position.add(s.v);
        s.m.rotation.x += 0.18;
        s.m.rotation.y += 0.14;
        (s.m.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 1 - s.life / 36);
        if (s.life >= 36) {
          scene.remove(s.m);
          (s.m.material as THREE.Material).dispose();
          shards.splice(i, 1);
        }
      }

      if (fx.shake > 0.005) {
        camera.position.set(
          (Math.random() - 0.5) * fx.shake,
          2.7 + (Math.random() - 0.5) * fx.shake,
          7.6
        );
        fx.shake *= 0.85;
      } else {
        camera.position.lerp(new THREE.Vector3(0, 2.7, 7.6), 0.18);
      }
      camera.lookAt(0, 0.3, -4);

      pipe.render();
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      pipe.dispose();
    };
  }, [equippedSigilSkin, fxQuality]);

  const multiplier = streak >= 8 ? '3x OVERDRIVE' : streak >= 4 ? '2x HOT' : streak >= 2 ? '1.5x COMBO' : '1x';
  const challengeTarget = initialChallenge?.targetScore || 0;
  const beatChallenge = challengeTarget > 0 && score > challengeTarget;

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* Friend Challenge Banner (Zero-Backend URL Challenge) */}
      {initialChallenge && (
        <div className="rounded-2xl border border-amber-400/55 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-cyan-500/15 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 arcane-glow-amber">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/60 bg-amber-500/20 text-amber-200">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                Friend Challenge • Daily Blitz #{initialChallenge.blitzNumber} ({initialChallenge.dateKey})
              </div>
              <div className="text-sm font-bold text-white">
                {initialChallenge.fromName ? `${initialChallenge.fromName} scored ` : 'Challenger scored '}
                <span className="font-mono-code text-amber-300">
                  {challengeTarget > 0 ? challengeTarget.toLocaleString() : 'a run'}
                </span>{' '}
                — Think you can beat them on the exact same wave seed?
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {phase !== 'playing' && (
              <button
                onClick={() => startGame('daily')}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-500/25 px-4 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-500/35 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" /> Accept Challenge
              </button>
            )}
            {onClearChallenge && (
              <button
                onClick={onClearChallenge}
                aria-label="Dismiss challenge banner"
                className="rounded-lg border border-slate-700 bg-slate-900/70 p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Top Arcade HUD */}
      <div className="arcane-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/50 bg-rose-500/20 text-rose-300">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg sm:text-xl font-bold text-slate-100">
                PATTERN BLITZ <span className="text-amber-400">3D ARCADE</span>
              </h1>
              {/* Daily Seeded vs Practice Switcher */}
              <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950/90 p-0.5 text-[11px] font-bold">
                <button
                  disabled={phase === 'playing'}
                  onClick={() => setMode('daily')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 transition cursor-pointer disabled:opacity-60 ${
                    mode === 'daily'
                      ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Calendar className="h-3 w-3" /> Daily #{activeBlitzNumber}
                </button>
                <button
                  disabled={phase === 'playing'}
                  onClick={() => setMode('practice')}
                  className={`rounded-md px-2.5 py-1 transition cursor-pointer disabled:opacity-60 ${
                    mode === 'practice'
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/45'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Practice
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              {mode === 'daily'
                ? `Shared UTC Seed (${activeDateKey}) • Everyone gets the exact same wave order today!`
                : 'Unlimited random wave order • Practice unlabeled pattern reflexes'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono-code text-xs">
          {challengeTarget > 0 && mode === 'daily' && (
            <div
              className={`rounded-xl border px-3 py-2 font-bold flex items-center gap-1 ${
                beatChallenge
                  ? 'border-emerald-400/70 bg-emerald-500/25 text-emerald-200'
                  : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
              }`}
            >
              <Target className="h-3.5 w-3.5" />
              {beatChallenge ? `BEATEN! (>${challengeTarget})` : `TARGET: ${challengeTarget}`}
            </div>
          )}
          <div className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-amber-300">
            {mode === 'daily' && dailyBest
              ? `TODAY: ${dailyBest.score}`
              : `BEST: ${blitzHighScore}`}{' '}
            <span className="text-slate-500">({blitzBestStreak}🔥)</span>
          </div>
          <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-cyan-200">
            SCORE: <strong>{score}</strong>
          </div>
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-amber-200 flex items-center gap-1">
            <Flame className="h-3.5 w-3.5 text-orange-400" /> {streak} ({multiplier})
          </div>
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-rose-200 flex items-center gap-1">
            {[1, 2, 3].map((h) => (
              <Heart
                key={h}
                className={`h-3.5 w-3.5 ${h <= hearts ? 'fill-rose-400 text-rose-400' : 'text-slate-700'}`}
              />
            ))}
          </div>
          <div
            className={`rounded-xl border px-3 py-2 font-bold ${
              timeLeft <= 10 && phase === 'playing'
                ? 'border-rose-400 bg-rose-500/25 text-rose-200 animate-pulse'
                : 'border-slate-700 bg-slate-900 text-slate-100'
            }`}
          >
            {timeLeft}s
          </div>
        </div>
      </div>

      {/* 3D Arcade Viewport + Incoming Threat Overlay */}
      <div className="arcane-panel relative overflow-hidden rounded-2xl border border-cyan-500/30">
        <div ref={mountRef} className="h-[220px] sm:h-[280px] w-full touch-pan-y select-none" />

        {phase === 'ready' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060a14]/72 backdrop-blur-xs p-5 text-center space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              {mode === 'daily'
                ? `Daily Blitz #${activeBlitzNumber} • Shared Global Seed`
                : 'Practice Mode • Unlimited Random Waves'}
            </div>
            <h2 className="font-display text-xl sm:text-3xl font-bold text-white">
              Defend the Arcane Core!
            </h2>
            <p className="max-w-lg text-xs sm:text-sm text-slate-300">
              Unseen coding interview constraint drones rush your 3D Core. Fire the matching Pattern Cannon (
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">1–8</kbd>) before impact to stack 3x multipliers!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={() => startGame()}
                className="flex items-center gap-2 rounded-xl border border-cyan-400/60 bg-gradient-to-r from-cyan-500/35 to-emerald-500/35 px-6 py-2.5 text-sm font-bold text-white hover:brightness-110 arcane-glow-cyan cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                {mode === 'daily' ? `Launch Daily Blitz #${activeBlitzNumber}` : 'Launch Practice Blitz'}
              </button>
              {mode === 'daily' && dailyBest && (
                <button
                  onClick={handleCopyChallengeLink}
                  className="flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                >
                  {copiedChallenge ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
                  {copiedChallenge ? 'Challenge Link Copied!' : `Challenge Friend (Beat ${dailyBest.score})`}
                </button>
              )}
            </div>
          </div>
        )}

        {phase === 'playing' && (
          <div className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
            <motion.div
              key={current.prompt}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-w-2xl rounded-2xl border border-amber-400/60 bg-[#070c18]/90 px-5 py-3.5 text-center backdrop-blur-md arcane-glow-amber"
            >
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-cyan-200">
                <Shield className="h-3 w-3" /> {current.constraint}
              </div>
              <div className="text-sm sm:text-base font-bold text-slate-100">{current.prompt}</div>
            </motion.div>
          </div>
        )}

        {phase === 'over' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060a14]/84 backdrop-blur-sm p-5 text-center space-y-2.5">
            <div className="flex items-center gap-2 font-display text-xl sm:text-2xl font-bold text-amber-300">
              <Trophy className="h-6 w-6" />
              {mode === 'daily' ? `DAILY BLITZ #${activeBlitzNumber} COMPLETE!` : 'BLITZ COMPLETE!'}
            </div>
            <div className="flex flex-wrap justify-center gap-4 font-mono-code text-xs sm:text-sm">
              <span className="text-cyan-300">Score: <strong>{score}</strong></span>
              <span className="text-amber-300">Best Streak: <strong>{maxStreak}</strong></span>
              {summary && <span className="text-emerald-300">+{summary.xpEarned} XP Earned!</span>}
            </div>
            {outcomes.length > 0 && (
              <div className="text-sm tracking-widest" aria-label="Wave outcomes">
                {outcomes.slice(0, 20).map((o) => (o === 'hit' ? '🟢' : '🔴')).join('')}
              </div>
            )}
            {challengeTarget > 0 && mode === 'daily' && (
              <div
                className={`rounded-full border px-3 py-1 text-xs font-bold ${
                  beatChallenge
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                }`}
              >
                {beatChallenge
                  ? `🏆 CHALLENGE CONQUERED! You beat ${initialChallenge?.fromName || 'the challenger'}'s ${challengeTarget} by +${score - challengeTarget}!`
                  : `So close! Needed ${challengeTarget - score + 1} more pts to beat ${challengeTarget}.`}
              </div>
            )}
            {summary?.isNewRecord && (
              <div className="rounded-full border border-amber-400/60 bg-amber-500/20 px-3 py-0.5 text-[11px] font-bold text-amber-200">
                ★ NEW PERSONAL HIGH SCORE! ★
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                onClick={() => startGame()}
                className="flex items-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-500/25 px-5 py-2 text-xs sm:text-sm font-bold text-emerald-100 hover:bg-emerald-500/35 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" /> Play Again
              </button>
              <button
                onClick={handleCopyScoreCard}
                className="flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-500/20 px-4 py-2 text-xs sm:text-sm font-bold text-amber-100 hover:bg-amber-500/30 cursor-pointer"
              >
                {copiedScoreCard ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
                {copiedScoreCard ? 'Score Card Copied!' : 'Copy Score Card'}
              </button>
              <a
                href={buildXShareUrl(blitzShareText)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-500/25"
              >
                Share on X
              </a>
              <a
                href={buildLinkedInShareUrl(
                  mode === 'daily' ? buildBlitzChallengeUrl(activeDateKey, score) : undefined
                )}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/40"
              >
                LinkedIn
              </a>
              {mode === 'daily' && (
                <button
                  onClick={handleCopyChallengeLink}
                  className="flex items-center gap-1.5 rounded-xl border border-violet-400/50 bg-violet-500/15 px-3.5 py-2 text-xs font-bold text-violet-100 hover:bg-violet-500/25 cursor-pointer"
                >
                  {copiedChallenge ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
                  {copiedChallenge ? 'Link Copied!' : 'Challenge URL'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Live Signal Feedback Strip */}
      <AnimatePresence mode="wait">
        {banner && (
          <motion.div
            key={banner.text}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold ${
              banner.ok
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
            }`}
          >
            {banner.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 8 Glowing Pattern Cannons */}
      <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-4">
        {CANNONS.map((c) => (
          <motion.button
            key={c.id}
            whileTap={{ scale: 0.96 }}
            disabled={phase !== 'playing'}
            onClick={() => fireCannon(c.id)}
            className={`relative rounded-xl border p-3.5 text-left transition disabled:opacity-45 cursor-pointer ${c.color}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold">{c.label}</span>
              <kbd className="rounded border border-white/20 bg-black/40 px-1.5 py-0.5 font-mono-code text-[11px] font-bold">
                {c.keyNum}
              </kbd>
            </div>
            <div className="mt-1 text-[11px] opacity-80">{c.sub}</div>
          </motion.button>
        ))}
      </div>
    </div>
  );
};

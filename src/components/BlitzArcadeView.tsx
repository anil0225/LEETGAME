import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Heart, Play, RotateCcw, Shield, Sparkles, Trophy, Zap } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { PillarCategory } from '../types/game';
import { sfx } from '../lib/audio';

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

export const BlitzArcadeView: React.FC = () => {
  const { soundEnabled, blitzHighScore = 0, blitzBestStreak = 0, recordBlitzRun, recordPatternTelemetry } = useGameStore();
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [timeLeft, setTimeLeft] = useState(60);
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [current, setCurrent] = useState<BlitzPrompt>(() => BLITZ_DECK[0]);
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

  const pickNextPrompt = useCallback((prevPrompt?: string) => {
    const pool = BLITZ_DECK.filter((p) => p.prompt !== prevPrompt);
    const next = pool[Math.floor(Math.random() * pool.length)];
    setCurrent(next);
    fxRef.current.meteorZ = -13;
    const cannon = CANNONS.find((c) => c.id === next.answer);
    fxRef.current.meteorColor = cannon?.hex ?? 0xf59e0b;
  }, []);

  const endGame = useCallback(
    (finalScore: number, finalMaxStreak: number) => {
      setPhase('over');
      fxRef.current.playing = false;
      const res = recordBlitzRun(finalScore, finalMaxStreak);
      setSummary(res);
      sfx.victory(soundEnabled);
    },
    [recordBlitzRun, soundEnabled]
  );

  const startGame = () => {
    sfx.laserCast(soundEnabled);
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
    pickNextPrompt();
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

  // 3D Three.js Space-Defense Canvas
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 250;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060a14, 0.045);
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 80);
    camera.position.set(0, 2.6, 7.2);
    camera.lookAt(0, 0.3, -4);

    scene.add(new THREE.AmbientLight(0x88bbee, 1.0));
    const coreLight = new THREE.PointLight(0x22d3ee, 35, 30);
    coreLight.position.set(0, 2, 4);
    scene.add(coreLight);

    // Hyper-tunnel starfield rushing toward player
    const starCount = 260;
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
      new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.12, transparent: true, opacity: 0.75 })
    );
    scene.add(stars);

    // Runway grid
    const grid = new THREE.GridHelper(32, 32, 0x164e63, 0x0b1526);
    grid.position.set(0, -1.6, -6);
    scene.add(grid);

    // Player 3D Arcane Core Shield (foreground)
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, -0.35, 3.2);
    const coreMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x0891b2,
        emissiveIntensity: 1.2,
        metalness: 0.65,
        roughness: 0.2,
        flatShading: true,
      })
    );
    const coreHalo = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.045, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.75 })
    );
    coreHalo.rotation.x = Math.PI / 2.4;
    coreGroup.add(coreMesh, coreHalo);
    scene.add(coreGroup);

    // Incoming Enemy Meteor Crystal
    const meteorMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      metalness: 0.7,
      roughness: 0.25,
      flatShading: true,
    });
    const meteor = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), meteorMat);
    const meteorWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(0.95, 0)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })
    );
    meteorWire.scale.setScalar(1.06);
    meteor.add(meteorWire);
    meteor.position.set(0, 0.35, -13);
    scene.add(meteor);

    // Laser Beam + Shards
    const laserMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0 });
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 12, 8), laserMat);
    laser.rotation.x = Math.PI / 2;
    laser.position.set(0, 0.1, -3);
    scene.add(laser);

    const shards: { m: THREE.Mesh; v: THREE.Vector3; life: number }[] = [];
    const shardGeo = new THREE.TetrahedronGeometry(0.16, 0);

    const spawnExplosion = (z: number, colorHex: number) => {
      for (let i = 0; i < 42; i++) {
        const m = new THREE.Mesh(
          shardGeo,
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 })
        );
        m.position.set(0, 0.35, z);
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .normalize()
          .multiplyScalar(0.14 + Math.random() * 0.22);
        scene.add(m);
        shards.push({ m, v, life: 0 });
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 250;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const fx = fxRef.current;

      // Scroll tunnel stars
      const posAttr = starGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < starCount; i++) {
        let z = posAttr.getZ(i) + (fx.playing ? 0.22 : 0.06);
        if (z > 6) z = -28;
        posAttr.setZ(i, z);
      }
      posAttr.needsUpdate = true;

      // Animate Core
      coreMesh.rotation.y = t * 1.4;
      coreHalo.rotation.z = -t * 1.8;

      if (fx.hitFlash > 0) {
        fx.hitFlash = Math.max(0, fx.hitFlash - 0.05);
        coreLight.color.setHex(fx.hitFlash > 0.1 ? 0xf43f5e : 0x22d3ee);
      } else {
        coreLight.color.setHex(0x22d3ee);
      }

      // Trigger blast FX
      if (fx.blastBurst > 0) {
        spawnExplosion(meteor.position.z, fx.blastColor);
        laserMat.color.setHex(fx.blastColor);
        laserMat.opacity = 0.95;
        fx.blastBurst = 0;
      }
      if (laserMat.opacity > 0) {
        laserMat.opacity = Math.max(0, laserMat.opacity - 0.08);
      }

      // Meteor advance
      meteor.visible = fx.playing;
      if (fx.playing) {
        fx.meteorZ += fx.meteorSpeed;
        meteor.position.set(Math.sin(t * 2.5) * 0.35, 0.35 + Math.cos(t * 3) * 0.15, fx.meteorZ);
        meteor.rotation.x = t * 1.4;
        meteor.rotation.y = t * 1.8;
        meteorMat.color.setHex(fx.meteorColor);
        meteorMat.emissive.setHex(fx.meteorColor);
        if (fx.meteorZ >= 2.2) {
          fx.meteorZ = -13;
          onMeteorImpactRef.current();
        }
      }

      // Shards update
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.life++;
        s.m.position.add(s.v);
        s.m.rotation.x += 0.18;
        s.m.rotation.y += 0.14;
        (s.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - s.life / 36);
        if (s.life >= 36) {
          scene.remove(s.m);
          (s.m.material as THREE.Material).dispose();
          shards.splice(i, 1);
        }
      }

      // Camera shake
      if (fx.shake > 0.005) {
        camera.position.set(
          (Math.random() - 0.5) * fx.shake,
          2.6 + (Math.random() - 0.5) * fx.shake,
          7.2
        );
        fx.shake *= 0.85;
      } else {
        camera.position.lerp(new THREE.Vector3(0, 2.6, 7.2), 0.18);
      }
      camera.lookAt(0, 0.3, -4);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  const multiplier = streak >= 8 ? '3x OVERDRIVE' : streak >= 4 ? '2x HOT' : streak >= 2 ? '1.5x COMBO' : '1x';

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-5">
      {/* Top Arcade HUD */}
      <div className="arcane-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/50 bg-rose-500/20 text-rose-300">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-100">
              PATTERN BLITZ <span className="text-amber-400">3D ARCADE</span>
            </h1>
            <p className="text-xs text-slate-400">
              60-Second Interview Reflex Trainer • Blast incoming constraint meteors with keys <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">1–8</kbd> or click!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono-code text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-amber-300">
            BEST: <strong>{blitzHighScore}</strong> ({blitzBestStreak} streak)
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
        <div ref={mountRef} className="h-[250px] sm:h-[280px] w-full" />

        {phase === 'ready' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060a14]/70 backdrop-blur-xs p-6 text-center space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-amber-200">
              <Sparkles className="h-3.5 w-3.5" /> Train Pure Unlabeled Pattern Reflexes
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Defend the Arcane Core!
            </h2>
            <p className="max-w-lg text-sm text-slate-300">
              Unseen LeetCode constraint meteors rush your 3D Core. Fire the matching Pattern Cannon (<kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">1–8</kbd>) before impact to stack 3x Overdrive multipliers and earn bonus XP!
            </p>
            <button
              onClick={startGame}
              className="flex items-center gap-2 rounded-xl border border-cyan-400/60 bg-gradient-to-r from-cyan-500/35 to-emerald-500/35 px-7 py-3 text-sm font-bold text-white hover:brightness-110 arcane-glow-cyan cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" /> Launch 60s Blitz
            </button>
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
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060a14]/80 backdrop-blur-sm p-6 text-center space-y-3">
            <div className="flex items-center gap-2 font-display text-2xl font-bold text-amber-300">
              <Trophy className="h-6 w-6" /> BLITZ COMPLETE!
            </div>
            <div className="flex flex-wrap justify-center gap-4 font-mono-code text-sm">
              <span className="text-cyan-300">Score: <strong>{score}</strong></span>
              <span className="text-amber-300">Best Streak: <strong>{maxStreak}</strong></span>
              {summary && <span className="text-emerald-300">+{summary.xpEarned} XP Earned!</span>}
            </div>
            {summary?.isNewRecord && (
              <div className="rounded-full border border-amber-400/60 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200">
                ★ NEW PERSONAL HIGH SCORE! ★
              </div>
            )}
            <button
              onClick={startGame}
              className="mt-2 flex items-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-500/25 px-6 py-2.5 text-sm font-bold text-emerald-100 hover:bg-emerald-500/35 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" /> Play Again
            </button>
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

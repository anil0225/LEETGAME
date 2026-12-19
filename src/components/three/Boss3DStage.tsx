import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquareQuote, Shield, ShieldCheck, ShieldX, Swords } from 'lucide-react';
import { BossEncounter, BossRunResult, SigilSkinId, WorldDefinition } from '../../types/game';
import { FOG_BOSS_PORTRAITS, getBossDialogue } from '../../content/storyCampaign';

interface Props {
  world: WorldDefinition;
  boss?: BossEncounter;
  sigilSkin?: SigilSkinId;
  running: boolean;
  result: BossRunResult | null;
  runCounter: number;
}

interface FloatingCallout {
  id: number;
  text: string;
  color: string;
  x: number;
  y: number;
}

interface ShardParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rot: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface Bolt {
  mesh: THREE.Mesh;
  t: number;
  speed: number;
}

export const Boss3DStage: React.FC<Props> = ({
  world,
  boss: bossOverride,
  sigilSkin = 'initiate',
  running,
  result,
  runCounter,
}) => {
  const activeBoss = bossOverride || world.boss;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [edgeFlash, setEdgeFlash] = useState<'none' | 'emerald' | 'crimson'>('none');

  const dialogue = activeBoss.dialogue || getBossDialogue(world.id, activeBoss.bossName, activeBoss.expectedComplexity.time);
  const [bossQuote, setBossQuote] = useState<string>(dialogue.onIntro);
  const fogPortrait = !bossOverride ? FOG_BOSS_PORTRAITS[world.id] : undefined;

  const stateRef = useRef({
    running: false,
    shieldStates: [false, false, false] as [boolean, boolean, boolean],
    slain: false,
    shake: 0,
    bossFlashCrimson: 0,
    shockwaveT: -1,
    triggerBurstQueue: [] as { color: number; count: number; spread: number }[],
    triggerBolts: 0,
  });

  useEffect(() => {
    stateRef.current.running = running;
    if (running) {
      stateRef.current.triggerBolts = 7;
    }
  }, [running]);

  useEffect(() => {
    if (!result || runCounter === 0) return;

    const s1 = result.shields[0].passed;
    const s2 = result.shields[1].passed;
    const s3 = result.shields[2].passed;
    stateRef.current.shieldStates = [s1, s2, s3];
    stateRef.current.slain = result.allPassed;

    const newCallouts: FloatingCallout[] = [];
    const baseId = Date.now();

    if (s1) {
      stateRef.current.triggerBurstQueue.push({ color: 0x22d3ee, count: 42, spread: 0.14 });
      newCallouts.push({ id: baseId + 1, text: 'SHIELD I BROKEN! -333', color: 'text-cyan-300', x: 52, y: 26 });
    }
    if (s2) {
      stateRef.current.triggerBurstQueue.push({ color: 0xf59e0b, count: 48, spread: 0.16 });
      newCallouts.push({ id: baseId + 2, text: 'EDGE SHIELD SHATTERED! -333', color: 'text-amber-300', x: 60, y: 42 });
    }
    if (s3) {
      stateRef.current.triggerBurstQueue.push({ color: 0x10b981, count: 160, spread: 0.3 });
      stateRef.current.shake = 0.6;
      setBossQuote(dialogue.onDefeat);
      setEdgeFlash('emerald');
      newCallouts.push({ id: baseId + 3, text: 'BOSS OBLITERATED! ★ CRIT!', color: 'text-emerald-300', x: 55, y: 58 });
    } else {
      stateRef.current.shake = s1 || s2 ? 0.3 : 0.22;
      stateRef.current.bossFlashCrimson = 1.0;
      stateRef.current.shockwaveT = 0;
      setBossQuote(s1 || s2 ? dialogue.onShieldCrack : dialogue.onDeflect);
      setEdgeFlash('crimson');
      const blocker = !s1
        ? 'CORRECTNESS SHIELD HELD!'
        : !s2
          ? 'DEFLECTED BY EDGE SHIELD!'
          : 'SCALE SHIELD HELD — OPTIMIZE BIG-O!';
      newCallouts.push({ id: baseId + 4, text: blocker, color: 'text-rose-300', x: 56, y: 54 });
    }

    setCallouts(newCallouts);
    const tFlash = window.setTimeout(() => setEdgeFlash('none'), 550);
    const timer = window.setTimeout(() => setCallouts([]), 2400);
    return () => {
      window.clearTimeout(tFlash);
      window.clearTimeout(timer);
    };
  }, [result, runCounter, dialogue.onDefeat, dialogue.onDeflect, dialogue.onShieldCrack]);

  useEffect(() => {
    stateRef.current = {
      running: false,
      shieldStates: [false, false, false],
      slain: false,
      shake: 0,
      bossFlashCrimson: 0,
      shockwaveT: -1,
      triggerBurstQueue: [],
      triggerBolts: 0,
    };
    setCallouts([]);
    setBossQuote(dialogue.onIntro);
  }, [world.id, activeBoss.id, dialogue.onIntro]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 860;
    const height = container.clientHeight || 215;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(0, 1.85, 9.8);
    camera.lookAt(0, 0.1, 0);

    scene.add(new THREE.AmbientLight(0x88bbee, 0.95));
    const leftLight = new THREE.PointLight(0x22d3ee, 30, 24);
    leftLight.position.set(-5, 3, 4);
    scene.add(leftLight);
    const rightLight = new THREE.PointLight(world.isFogGauntlet ? 0xf43f5e : 0xf59e0b, 34, 24);
    rightLight.position.set(4, 3, 4);
    scene.add(rightLight);

    const grid = new THREE.GridHelper(22, 22, 0x164e63, 0x0c172a);
    grid.position.y = -2.0;
    scene.add(grid);

    // Boss Arcane Floor Rune Ring
    const floorSigil = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.08, 6),
      new THREE.MeshBasicMaterial({
        color: world.isFogGauntlet ? 0xf43f5e : 0x22d3ee,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
      })
    );
    floorSigil.rotation.x = -Math.PI / 2;
    floorSigil.position.set(2.3, -1.96, 0);
    scene.add(floorSigil);

    // Player Arcane Sigil (Evolves with equippedSigilSkin!)
    const playerGroup = new THREE.Group();
    playerGroup.position.set(-4.3, 0, 0);

    const skinGeo =
      sigilSkin === 'grand-cipher'
        ? new THREE.TorusKnotGeometry(0.54, 0.16, 64, 10)
        : sigilSkin === 'aether-torus'
          ? new THREE.TorusKnotGeometry(0.48, 0.14, 48, 8)
          : sigilSkin === 'yggdrasil-crown'
            ? new THREE.DodecahedronGeometry(0.68, 0)
            : sigilSkin === 'prism-weaver'
              ? new THREE.IcosahedronGeometry(0.66, 0)
              : new THREE.OctahedronGeometry(0.65, 0);

    const skinColor =
      sigilSkin === 'grand-cipher'
        ? 0xfbbf24
        : sigilSkin === 'aether-torus'
          ? 0xa78bfa
          : sigilSkin === 'yggdrasil-crown'
            ? 0x10b981
            : 0x22d3ee;

    const playerCore = new THREE.Mesh(
      skinGeo,
      new THREE.MeshStandardMaterial({
        color: skinColor,
        emissive: skinColor,
        emissiveIntensity: 0.9,
        metalness: 0.65,
        roughness: 0.2,
        flatShading: true,
      })
    );
    const playerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.04, 8, 36),
      new THREE.MeshBasicMaterial({ color: skinColor, transparent: true, opacity: 0.8 })
    );
    playerGroup.add(playerCore, playerRing);

    if (sigilSkin !== 'initiate') {
      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.03, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.65 })
      );
      outerRing.rotation.x = Math.PI / 2;
      playerGroup.add(outerRing);
    }
    scene.add(playerGroup);

    // Procedural Boss Entity
    const bossGroup = new THREE.Group();
    bossGroup.position.set(2.3, 0.1, 0);

    const bossGeo = world.isFogGauntlet
      ? new THREE.TorusKnotGeometry(1.0, 0.28, 72, 12)
      : world.act === 1
        ? new THREE.IcosahedronGeometry(1.15, 0)
        : world.act === 2
          ? new THREE.OctahedronGeometry(1.2, 0)
          : world.act === 3
            ? new THREE.DodecahedronGeometry(1.18, 0)
            : new THREE.TorusKnotGeometry(0.92, 0.26, 64, 10);

    const baseBossColor = world.isFogGauntlet
      ? 0xf43f5e
      : world.accentColor === 'amber'
        ? 0xf59e0b
        : world.accentColor === 'emerald'
          ? 0x10b981
          : world.accentColor === 'violet'
            ? 0xa78bfa
            : 0x38bdf8;

    const bossMat = new THREE.MeshStandardMaterial({
      color: baseBossColor,
      emissive: baseBossColor,
      emissiveIntensity: 0.55,
      metalness: 0.72,
      roughness: 0.22,
      flatShading: true,
    });
    const bossCore = new THREE.Mesh(bossGeo, bossMat);
    const bossWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(bossGeo),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34 })
    );
    bossWire.scale.setScalar(1.04);
    bossCore.add(bossWire);
    bossGroup.add(bossCore);

    // 3 Orbiting 3D Shield Rings
    const shieldConfigs = [
      { radius: 1.75, color: 0x22d3ee, tiltX: 0.55, tiltZ: 0.25 },
      { radius: 2.08, color: 0xf59e0b, tiltX: -0.6, tiltZ: -0.4 },
      { radius: 2.42, color: 0xa78bfa, tiltX: 0.9, tiltZ: 0.75 },
    ];
    const shieldMeshes = shieldConfigs.map((sc) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(sc.radius, 0.055, 10, 56),
        new THREE.MeshBasicMaterial({ color: sc.color, transparent: true, opacity: 0.85 })
      );
      m.rotation.set(sc.tiltX, 0, sc.tiltZ);
      bossGroup.add(m);
      return m;
    });

    // Jagged 3D Arcane Lightning Arc bridging Player -> Boss while casting
    const arcPtsCount = 14;
    const arcPositions = new Float32Array(arcPtsCount * 3);
    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
    const arcMat = new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0 });
    const lightningArc = new THREE.Line(arcGeo, arcMat);
    scene.add(lightningArc);

    const shockwave = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.85, 48),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    bossGroup.add(shockwave);
    scene.add(bossGroup);

    const shards: ShardParticle[] = [];
    const bolts: Bolt[] = [];
    const shardGeo = new THREE.TetrahedronGeometry(0.14, 0);
    const boltGeo = new THREE.SphereGeometry(0.14, 10, 10);

    const spawnBurst = (colorHex: number, count: number, spread: number) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
        const m = new THREE.Mesh(shardGeo, mat);
        m.position.copy(bossGroup.position);
        const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .normalize()
          .multiplyScalar(spread * (0.5 + Math.random() * 1.2));
        scene.add(m);
        shards.push({
          mesh: m,
          vel: dir,
          rot: new THREE.Vector3(Math.random() * 0.2, Math.random() * 0.2, Math.random() * 0.2),
          life: 0,
          maxLife: 45 + Math.random() * 35,
        });
      }
    };

    const spawnBolt = () => {
      const mat = new THREE.MeshBasicMaterial({ color: skinColor });
      const m = new THREE.Mesh(boltGeo, mat);
      m.scale.set(2.5, 0.75, 0.75);
      m.position.copy(playerGroup.position);
      scene.add(m);
      bolts.push({ mesh: m, t: 0, speed: 0.068 + Math.random() * 0.03 });
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 860;
      const h = container.clientHeight || 215;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let boltCooldown = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const st = stateRef.current;

      while (st.triggerBurstQueue.length > 0) {
        const b = st.triggerBurstQueue.shift()!;
        spawnBurst(b.color, b.count, b.spread);
      }
      if ((st.running || st.triggerBolts > 0) && boltCooldown <= 0) {
        spawnBolt();
        if (st.triggerBolts > 0) st.triggerBolts--;
        boltCooldown = 4;
      }
      if (boltCooldown > 0) boltCooldown--;

      // Animate jagged lightning arc when casting
      if (st.running || st.triggerBolts > 0) {
        arcMat.opacity = 0.9;
        const pos = arcGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < arcPtsCount; i++) {
          const u = i / (arcPtsCount - 1);
          const x = THREE.MathUtils.lerp(playerGroup.position.x, bossGroup.position.x, u);
          const jitter = i === 0 || i === arcPtsCount - 1 ? 0 : (Math.random() - 0.5) * 0.65;
          const y = THREE.MathUtils.lerp(playerGroup.position.y, bossGroup.position.y, u) + jitter;
          const z = i === 0 || i === arcPtsCount - 1 ? 0 : (Math.random() - 0.5) * 0.5;
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
      } else {
        arcMat.opacity = Math.max(0, arcMat.opacity - 0.12);
      }

      playerCore.rotation.y = t * (st.running ? 4.5 : 1.2);
      playerCore.rotation.x = Math.sin(t * 1.5) * 0.3;
      playerRing.rotation.x = t * 1.6;
      playerRing.rotation.y = t * 1.1;
      playerGroup.position.y = Math.sin(t * 2.2) * 0.16;
      floorSigil.rotation.z = t * 0.55;

      if (st.slain) {
        bossCore.scale.lerp(new THREE.Vector3(0.001, 0.001, 0.001), 0.12);
        bossCore.visible = bossCore.scale.x > 0.02;
      } else {
        bossCore.visible = true;
        const pulse = st.running ? 1.07 + Math.sin(t * 16) * 0.05 : 1 + Math.sin(t * 2.5) * 0.04;
        bossCore.scale.lerp(new THREE.Vector3(pulse, pulse, pulse), 0.15);
        bossCore.rotation.y = t * (world.isFogGauntlet ? 1.1 : 0.7);
        bossCore.rotation.x = Math.sin(t * 0.8) * 0.35;
        bossGroup.position.y = 0.1 + Math.sin(t * 1.9) * 0.18;
      }

      if (st.bossFlashCrimson > 0) {
        st.bossFlashCrimson = Math.max(0, st.bossFlashCrimson - 0.04);
        bossMat.emissive.setHex(st.bossFlashCrimson > 0.2 ? 0xf43f5e : baseBossColor);
        bossMat.emissiveIntensity = 0.55 + st.bossFlashCrimson * 1.8;
      } else {
        bossMat.emissive.setHex(baseBossColor);
        bossMat.emissiveIntensity = 0.55;
      }

      shieldMeshes.forEach((sm, idx) => {
        const broken = st.shieldStates[idx];
        sm.visible = !broken && !st.slain;
        sm.rotation.y = t * (idx % 2 === 0 ? 1.15 : -1.35);
        sm.rotation.z += 0.012 * (idx + 1);
      });

      if (st.shockwaveT >= 0) {
        st.shockwaveT += 0.045;
        const s = 1 + st.shockwaveT * 5.2;
        shockwave.scale.set(s, s, 1);
        (shockwave.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - st.shockwaveT));
        if (st.shockwaveT >= 1) st.shockwaveT = -1;
      }

      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.t += b.speed;
        const p = playerGroup.position.clone().lerp(bossGroup.position, Math.min(1, b.t));
        p.y += Math.sin(b.t * Math.PI) * 0.45;
        b.mesh.position.copy(p);
        if (b.t >= 1) {
          scene.remove(b.mesh);
          (b.mesh.material as THREE.Material).dispose();
          bolts.splice(i, 1);
        }
      }

      for (let i = shards.length - 1; i >= 0; i--) {
        const sh = shards[i];
        sh.life++;
        sh.mesh.position.add(sh.vel);
        sh.vel.multiplyScalar(0.96);
        sh.vel.y -= 0.003;
        sh.mesh.rotation.x += sh.rot.x;
        sh.mesh.rotation.y += sh.rot.y;
        (sh.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - sh.life / sh.maxLife);
        if (sh.life >= sh.maxLife) {
          scene.remove(sh.mesh);
          (sh.mesh.material as THREE.Material).dispose();
          shards.splice(i, 1);
        }
      }

      if (st.shake > 0.005) {
        camera.position.set(
          (Math.random() - 0.5) * st.shake,
          1.85 + (Math.random() - 0.5) * st.shake,
          9.8
        );
        st.shake *= 0.86;
      } else {
        camera.position.lerp(new THREE.Vector3(0, 1.85, 9.8), 0.15);
      }
      camera.lookAt(0, 0.1, 0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [world.id, world.act, world.accentColor, world.isFogGauntlet, sigilSkin]);

  const shieldsBroken = result ? result.shields.filter((s) => s.passed).length : 0;

  return (
    <div
      className={`arcane-panel relative overflow-hidden rounded-2xl border transition-shadow duration-300 ${
        edgeFlash === 'emerald'
          ? 'border-emerald-400 shadow-[inset_0_0_45px_rgba(16,185,129,0.35)]'
          : edgeFlash === 'crimson'
            ? 'border-rose-500 shadow-[inset_0_0_45px_rgba(244,63,94,0.35)]'
            : 'border-cyan-500/25'
      }`}
    >
      {!webglError && <div ref={mountRef} className="h-[200px] sm:h-[225px] w-full" />}

      {/* Floating Arcade Combat Callouts */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence>
          {callouts.map((c) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 12, scale: 0.85 }}
              animate={{ opacity: 1, y: -16, scale: 1.05 }}
              exit={{ opacity: 0, y: -34 }}
              transition={{ duration: 0.45 }}
              style={{ left: `${c.x}%`, top: `${c.y}%` }}
              className={`absolute -translate-x-1/2 font-display text-xs sm:text-sm font-extrabold tracking-wider drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] ${c.color}`}
            >
              {c.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Top-Left Boss Identity + Optional Fog Portrait */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2.5">
        {fogPortrait && (
          <img
            src={fogPortrait}
            alt={activeBoss.bossName}
            className="h-12 w-12 rounded-xl border border-rose-500/60 object-cover bg-slate-950 shadow-lg"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        )}
        <div className="rounded-xl border border-cyan-500/35 bg-[#060b16]/85 px-3 py-1.5 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Swords className="h-4 w-4 text-amber-400" />
            <span className="font-display text-sm font-bold text-slate-100">{activeBoss.bossName}</span>
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
              {activeBoss.difficulty}
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            {activeBoss.bossTitle} • Target {activeBoss.expectedComplexity.time} | {activeBoss.expectedComplexity.space}
          </div>
        </div>
      </div>

      {/* Top-Right Reactive Boss Speech Bubble */}
      <div className="pointer-events-none hidden md:flex absolute right-3 top-3 max-w-xs">
        <motion.div
          key={bossQuote}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-[#070b15]/85 px-3 py-2 text-[11px] leading-snug text-amber-100 backdrop-blur-md"
        >
          <MessageSquareQuote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>“{bossQuote}”</span>
        </motion.div>
      </div>

      {/* Bottom 3-Shield Live Status Strip */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="rounded-lg border border-cyan-500/30 bg-[#060b16]/85 px-2.5 py-1 text-[10px] font-mono-code text-cyan-300 backdrop-blur-md">
          {running
            ? '⚡ ARCANE LIGHTNING CHANNELING...'
            : result?.allPassed
              ? '★ BOSS SHATTERED — VICTORY!'
              : 'YOUR SIGIL ⟶ STRIKE TO SHATTER ALL 3 SHIELDS'}
        </div>

        <div className="flex gap-1.5">
          {([1, 2, 3] as const).map((num) => {
            const sr = result?.shields[num - 1];
            const label = num === 1 ? 'I: Correct' : num === 2 ? 'II: Edges' : 'III: Scale';
            const broken = sr?.passed;
            const failed = result && !sr?.passed;
            return (
              <div
                key={num}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold backdrop-blur-md ${
                  broken
                    ? 'border-emerald-400/60 bg-emerald-950/80 text-emerald-200'
                    : failed
                      ? 'border-rose-500/60 bg-rose-950/80 text-rose-200'
                      : 'border-slate-700 bg-[#060b16]/80 text-slate-300'
                }`}
              >
                {broken ? (
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                ) : failed ? (
                  <ShieldX className="h-3 w-3 text-rose-400" />
                ) : (
                  <Shield className="h-3 w-3 text-cyan-400" />
                )}
                <span>{label}</span>
              </div>
            );
          })}
          <span className="hidden sm:inline rounded-lg border border-slate-800 bg-[#060b16]/85 px-2 py-1 font-mono-code text-[10px] text-amber-300">
            HP {Math.round(((3 - shieldsBroken) / 3) * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
};

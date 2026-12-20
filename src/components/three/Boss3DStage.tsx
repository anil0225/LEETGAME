import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquareQuote, Shield, ShieldCheck, ShieldX, Swords } from 'lucide-react';
import { BossEncounter, BossRunResult, SigilSkinId, WorldDefinition } from '../../types/game';
import { FOG_BOSS_PORTRAITS, getBossDialogue } from '../../content/storyCampaign';
import { useGameStore } from '../../store/gameStore';
import { createArcanePipeline, createFresnelShieldMaterial, neonCoreMat } from './arcanePipeline';
import {
  buildBitFamiliar,
  buildBossConstruct,
  buildRunesmithHero,
  getBossArchetype,
} from './arcaneSculptures';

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
  const fxQuality = useGameStore((s) => s.fxQuality || 'ultra');
  const activeBoss = bossOverride || world.boss;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [edgeFlash, setEdgeFlash] = useState<'none' | 'emerald' | 'crimson'>('none');

  const dialogue =
    activeBoss.dialogue ||
    getBossDialogue(world.id, activeBoss.bossName, activeBoss.expectedComplexity.time);
  const [bossQuote, setBossQuote] = useState<string>(dialogue.onIntro);
  const fogPortrait = !bossOverride ? FOG_BOSS_PORTRAITS[world.id] : undefined;

  const stateRef = useRef({
    running: false,
    shieldStates: [false, false, false] as [boolean, boolean, boolean],
    slain: false,
    shake: 0,
    bossImpact: 0,
    shockwaveT: -1,
    triggerBurstQueue: [] as { color: number; count: number; spread: number }[],
    triggerBolts: 0,
  });

  useEffect(() => {
    stateRef.current.running = running;
    if (running) {
      stateRef.current.triggerBolts = 8;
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
      stateRef.current.triggerBurstQueue.push({ color: 0x22d3ee, count: 48, spread: 0.16 });
      newCallouts.push({ id: baseId + 1, text: 'HEX SHIELD I SHATTERED! -333', color: 'text-cyan-300', x: 54, y: 26 });
    }
    if (s2) {
      stateRef.current.triggerBurstQueue.push({ color: 0xf59e0b, count: 54, spread: 0.19 });
      newCallouts.push({ id: baseId + 2, text: 'EDGE DOME CRACKED! -333', color: 'text-amber-300', x: 60, y: 42 });
    }
    if (s3) {
      stateRef.current.triggerBurstQueue.push({ color: 0x10b981, count: 165, spread: 0.34 });
      stateRef.current.shake = 0.62;
      setBossQuote(dialogue.onDefeat);
      setEdgeFlash('emerald');
      newCallouts.push({ id: baseId + 3, text: 'BOSS OBLITERATED! ★ CRIT!', color: 'text-emerald-300', x: 56, y: 58 });
    } else {
      stateRef.current.shake = s1 || s2 ? 0.32 : 0.24;
      stateRef.current.bossImpact = 1.0;
      stateRef.current.shockwaveT = 0;
      setBossQuote(s1 || s2 ? dialogue.onShieldCrack : dialogue.onDeflect);
      setEdgeFlash('crimson');
      const blocker = !s1
        ? 'CORRECTNESS SHIELD HELD!'
        : !s2
          ? 'DEFLECTED BY EDGE SHIELD!'
          : 'SCALE DOME HELD — OPTIMIZE BIG-O!';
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
      bossImpact: 0,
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

    const pipe = createArcanePipeline(container, {
      fov: 38,
      fxQuality,
      bloomStrength: 0.30,
      bloomRadius: 0.35,
      bloomThreshold: 0.78,
      fogDensity: 0.018,
    });
    if (!pipe) {
      setWebglError(true);
      return;
    }

    const { renderer, scene, camera } = pipe;
    camera.position.set(0, 1.55, 8.2);
    camera.lookAt(-0.35, 0.1, 0);

    // Three-point Arcane Studio Lighting + Crisp Front Fill for sculpted armor facets
    scene.add(new THREE.AmbientLight(0x94c5f8, 0.75));
    const frontKey = new THREE.DirectionalLight(0xe0f2fe, 1.45);
    frontKey.position.set(1.5, 4.5, 7.5);
    scene.add(frontKey);

    const keyHero = new THREE.PointLight(0x22d3ee, 28, 22);
    keyHero.position.set(-4.5, 3.6, 4.5);
    scene.add(keyHero);

    const baseBossColor = world.isFogGauntlet
      ? 0xf43f5e
      : world.accentColor === 'amber'
        ? 0xf59e0b
        : world.accentColor === 'emerald'
          ? 0x10b981
          : world.accentColor === 'violet'
            ? 0xa78bfa
            : 0x38bdf8;

    const keyBoss = new THREE.PointLight(baseBossColor, 34, 24);
    keyBoss.position.set(3.8, 3.5, 4.8);
    scene.add(keyBoss);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.25);
    rimLight.position.set(0, 8, -7);
    scene.add(rimLight);

    // Arena Grid + Glowing Floor Pedestals
    const grid = new THREE.GridHelper(28, 28, 0x164e63, 0x0b1526);
    grid.position.y = -2.05;
    scene.add(grid);

    const heroPad = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.22, 6),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    heroPad.rotation.x = -Math.PI / 2;
    heroPad.position.set(-3.15, -2.0, 0);
    scene.add(heroPad);

    const bossPad = new THREE.Mesh(
      new THREE.RingGeometry(2.15, 2.35, 6),
      new THREE.MeshBasicMaterial({ color: baseBossColor, side: THREE.DoubleSide, transparent: true, opacity: 0.48 })
    );
    bossPad.rotation.x = -Math.PI / 2;
    bossPad.position.set(1.95, -2.0, 0);
    scene.add(bossPad);

    // Ambient floating dust runes
    const dustCount = 90;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 18;
      dustPos[i * 3 + 1] = Math.random() * 6 - 1.8;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: 0x67e8f9, size: 0.08, transparent: true, opacity: 0.65 })
    );
    scene.add(dust);

    // 1. Articulated Runesmith Hero + Orbiting Bit Familiar (Left)
    const heroRig = buildRunesmithHero(sigilSkin);
    heroRig.group.position.set(-3.15, -0.35, 0);
    heroRig.group.scale.setScalar(1.18);
    scene.add(heroRig.group);

    const bitRig = buildBitFamiliar();
    bitRig.group.position.set(-2.05, 0.95, 0.85);
    scene.add(bitRig.group);

    // 2. Articulated Boss Construct (Right)
    const archetype = getBossArchetype(world);
    const bossAnchor = new THREE.Group();
    bossAnchor.position.set(1.95, 0.0, 0);
    const bossRig = buildBossConstruct(archetype, baseBossColor);
    bossAnchor.add(bossRig.group);

    // 3 Concentric Translucent GLSL Fresnel Hex Energy Shield Domes
    const shieldSpecs = [
      { radius: 1.75, color: 0x22d3ee, opacity: 0.36 },
      { radius: 2.08, color: 0xf59e0b, opacity: 0.30 },
      { radius: 2.40, color: 0xa78bfa, opacity: 0.25 },
    ];
    const shieldDomes = shieldSpecs.map((sc) => {
      const domeGroup = new THREE.Group();
      const domeGeo = new THREE.IcosahedronGeometry(sc.radius, 1);
      const shaderMat = createFresnelShieldMaterial(sc.color, sc.opacity);
      const domeMesh = new THREE.Mesh(domeGeo, shaderMat);
      const hexWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(domeGeo),
        new THREE.LineBasicMaterial({ color: sc.color, transparent: true, opacity: 0.22 })
      );
      hexWire.scale.setScalar(1.005);
      domeGroup.add(domeMesh, hexWire);
      bossAnchor.add(domeGroup);
      return { group: domeGroup, shaderMat };
    });

    const shockwave = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.92, 48),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    bossAnchor.add(shockwave);
    scene.add(bossAnchor);

    // Jagged 3D Arcane Lightning Arc
    const arcPtsCount = 16;
    const arcPositions = new Float32Array(arcPtsCount * 3);
    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
    const arcMat = new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0 });
    const lightningArc = new THREE.Line(arcGeo, arcMat);
    scene.add(lightningArc);

    // Dynamic Shards & Plasma Bolts
    const shards: ShardParticle[] = [];
    const bolts: Bolt[] = [];
    const shardGeo = new THREE.OctahedronGeometry(0.15, 0);
    const boltGeo = new THREE.SphereGeometry(0.16, 10, 10);

    const spawnBurst = (colorHex: number, count: number, spread: number) => {
      for (let i = 0; i < count; i++) {
        const mat = neonCoreMat(colorHex, 2.0);
        mat.transparent = true;
        const m = new THREE.Mesh(shardGeo, mat);
        m.position.copy(bossAnchor.position);
        const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .normalize()
          .multiplyScalar(spread * (0.5 + Math.random() * 1.25));
        scene.add(m);
        shards.push({
          mesh: m,
          vel: dir,
          rot: new THREE.Vector3(Math.random() * 0.22, Math.random() * 0.22, Math.random() * 0.22),
          life: 0,
          maxLife: 45 + Math.random() * 35,
        });
      }
    };

    const spawnBolt = () => {
      const m = new THREE.Mesh(boltGeo, neonCoreMat(0x22d3ee, 2.4));
      m.scale.set(2.8, 0.7, 0.7);
      m.position.set(heroRig.group.position.x + 0.9, heroRig.group.position.y + 0.2, 0.2);
      scene.add(m);
      bolts.push({ mesh: m, t: 0, speed: 0.072 + Math.random() * 0.03 });
    };

    // Subtle Drag-to-Inspect Orbit Camera (smoothly glides back to combat framing on release)
    let dragging = false;
    let prevX = 0;
    let prevY = 0;
    const inspectOffset = { yaw: 0, pitch: 0 };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      inspectOffset.yaw = Math.max(-0.85, Math.min(0.85, inspectOffset.yaw - (e.clientX - prevX) * 0.008));
      inspectOffset.pitch = Math.max(-0.35, Math.min(0.45, inspectOffset.pitch + (e.clientY - prevY) * 0.006));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      pipe.resize(container.clientWidth || 860, container.clientHeight || 240);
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

      // Update Articulated Hero & Orbiting Bit Familiar
      heroRig.update(t, { casting: st.running || st.triggerBolts > 0, victory: st.slain });
      bitRig.update(t, { casting: st.running || st.triggerBolts > 0, victory: st.slain });
      bitRig.group.position.set(
        -2.05 + Math.cos(t * 1.9) * 0.45 + (st.running ? 0.45 : 0),
        0.95 + Math.sin(t * 2.8) * 0.22,
        0.75 + Math.sin(t * 1.9) * 0.45
      );

      // Update Articulated Boss
      if (st.slain) {
        bossRig.group.scale.lerp(new THREE.Vector3(0.001, 0.001, 0.001), 0.12);
        bossRig.group.visible = bossRig.group.scale.x > 0.02;
      } else {
        bossRig.group.visible = true;
        bossRig.group.scale.lerp(new THREE.Vector3(1.12, 1.12, 1.12), 0.12);
        bossRig.update(t, { impact: st.bossImpact });
      }

      if (st.bossImpact > 0) {
        st.bossImpact = Math.max(0, st.bossImpact - 0.035);
      }
      bossRig.setCrimsonFlash?.(st.bossImpact);

      // Update 3 Translucent Fresnel Hex Energy Domes
      shieldDomes.forEach((sd, idx) => {
        const broken = st.shieldStates[idx];
        sd.group.visible = !broken && !st.slain;
        sd.group.rotation.y = t * (idx % 2 === 0 ? 0.42 : -0.55);
        sd.group.rotation.x = Math.sin(t * 0.5 + idx) * 0.25;
        sd.shaderMat.uniforms.uTime.value = t;
        sd.shaderMat.uniforms.uImpact.value = st.bossImpact;
      });

      // Jagged Arcane Lightning Arc
      if (st.running || st.triggerBolts > 0) {
        arcMat.opacity = 0.95;
        const pos = arcGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < arcPtsCount; i++) {
          const u = i / (arcPtsCount - 1);
          const x = THREE.MathUtils.lerp(-3.2, 2.2, u);
          const jitter = i === 0 || i === arcPtsCount - 1 ? 0 : (Math.random() - 0.5) * 0.65;
          const y = THREE.MathUtils.lerp(0.15, 0.1, u) + jitter;
          const z = i === 0 || i === arcPtsCount - 1 ? 0 : (Math.random() - 0.5) * 0.55;
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
      } else {
        arcMat.opacity = Math.max(0, arcMat.opacity - 0.14);
      }

      // Shockwave Ring
      if (st.shockwaveT >= 0) {
        st.shockwaveT += 0.045;
        const s = 1 + st.shockwaveT * 5.2;
        shockwave.scale.set(s, s, 1);
        (shockwave.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - st.shockwaveT));
        if (st.shockwaveT >= 1) st.shockwaveT = -1;
      }

      // Update Bolts & Shards
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.t += b.speed;
        const startPos = new THREE.Vector3(-3.2, 0.15, 0.2);
        const p = startPos.lerp(bossAnchor.position, Math.min(1, b.t));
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
        sh.vel.y -= 0.0035;
        sh.mesh.rotation.x += sh.rot.x;
        sh.mesh.rotation.y += sh.rot.y;
        (sh.mesh.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 1 - sh.life / sh.maxLife);
        if (sh.life >= sh.maxLife) {
          scene.remove(sh.mesh);
          (sh.mesh.material as THREE.Material).dispose();
          shards.splice(i, 1);
        }
      }

      heroPad.rotation.z = -t * 0.4;
      bossPad.rotation.z = t * 0.5;
      dust.rotation.y = t * 0.03;

      // Smooth return from Drag-to-Inspect + gentle cinematic sway + victory zoom
      if (!dragging) {
        inspectOffset.yaw *= 0.92;
        inspectOffset.pitch *= 0.92;
      }
      const aspectBoost = camera.aspect < 2.25 ? 1.38 : camera.aspect < 3.0 ? 1.16 : 1;
      const dist = (st.slain ? 6.8 : 8.2) * aspectBoost;
      const swayYaw = Math.sin(t * 0.45) * 0.06 + inspectOffset.yaw;
      const elev = 0.17 + inspectOffset.pitch;

      const camX = dist * Math.sin(swayYaw) * Math.cos(elev);
      const camY = dist * Math.sin(elev) + 0.15;
      const camZ = dist * Math.cos(swayYaw) * Math.cos(elev);

      if (st.shake > 0.005) {
        camera.position.set(
          camX + (Math.random() - 0.5) * st.shake,
          camY + (Math.random() - 0.5) * st.shake,
          camZ
        );
        st.shake *= 0.86;
      } else {
        camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.16);
      }
      camera.lookAt(st.slain ? -0.6 : -0.35, 0.15, 0);

      pipe.render();
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      pipe.dispose();
    };
  }, [world, sigilSkin, fxQuality]);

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
      {!webglError && (
        <div ref={mountRef} className="h-[195px] sm:h-[245px] w-full select-none touch-pan-y" />
      )}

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
      <div className="pointer-events-none absolute left-2.5 sm:left-3 top-2.5 sm:top-3 flex items-center gap-2 sm:gap-2.5 max-w-[calc(100%-1.25rem)]">
        {fogPortrait && (
          <img
            src={fogPortrait}
            alt={activeBoss.bossName}
            className="h-9 w-9 sm:h-12 sm:w-12 rounded-xl border border-rose-500/60 object-cover bg-slate-950 shadow-lg shrink-0"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        )}
        <div className="rounded-xl border border-cyan-500/35 bg-[#060b16]/80 px-2.5 sm:px-3 py-1 sm:py-1.5 backdrop-blur-md">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Swords className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400 shrink-0" />
            <span className="font-display text-xs sm:text-sm font-bold text-slate-100 truncate">
              {activeBoss.bossName}
            </span>
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold text-amber-300 shrink-0">
              {activeBoss.difficulty}
            </span>
          </div>
          <div className="hidden sm:block text-[11px] text-slate-400">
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
      <div className="pointer-events-none absolute bottom-2.5 sm:bottom-3 left-2.5 sm:left-3 right-2.5 sm:right-3 flex flex-wrap items-center justify-end sm:justify-between gap-2">
        <div className="hidden sm:block rounded-lg border border-cyan-500/30 bg-[#060b16]/80 px-2.5 py-1 text-[10px] font-mono-code text-cyan-300 backdrop-blur-md">
          {running
            ? '⚡ RUNESMITH CHANNELING ARCANE BOLTS...'
            : result?.allPassed
              ? '★ BOSS SHATTERED — VICTORY!'
              : 'DRAG TO INSPECT 3D CONSTRUCTS • STRIKE TO SHATTER HEX DOMES'}
        </div>

        <div className="flex flex-wrap gap-1 sm:gap-1.5">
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

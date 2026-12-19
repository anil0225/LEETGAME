import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Compass, Lock, RotateCw, Sparkles, Star } from 'lucide-react';
import { ALL_WORLDS, getNextRecommendedWorld, isWorldUnlocked } from '../../content/curriculum';
import { WorldDefinition, WorldId } from '../../types/game';
import { useGameStore } from '../../store/gameStore';
import { computeRustPercent } from '../../lib/rust';
import { sfx } from '../../lib/audio';

interface Props {
  onSelectWorld: (worldId: WorldId) => void;
}

// Compute 3D ascending constellation coordinates for all 21 worlds
function computeWorld3DPosition(world: WorldDefinition): THREE.Vector3 {
  const actOffsets: Record<number, number> = {
    0: -11.5,
    1: -6.0,
    2: 0.0,
    3: 6.0,
    4: 11.5,
  };
  const baseX = actOffsets[world.act] ?? 0;
  const actWorlds = ALL_WORLDS.filter((w) => w.act === world.act);
  const idx = actWorlds.findIndex((w) => w.id === world.id);
  const count = actWorlds.length;

  if (world.isFogGauntlet) {
    return new THREE.Vector3(baseX + 2.35, 1.35 + world.act * 0.25, 0);
  }

  const nonFog = actWorlds.filter((w) => !w.isFogGauntlet);
  const nfIdx = nonFog.findIndex((w) => w.id === world.id);
  const nfCount = nonFog.length;
  const spreadZ = nfCount <= 1 ? 0 : ((nfIdx / (nfCount - 1)) - 0.5) * Math.min(8.4, nfCount * 1.65);
  const arcX = baseX - Math.abs(spreadZ) * 0.16;
  const heightY = Math.sin((idx / Math.max(1, count)) * Math.PI) * 1.0 + (world.act - 1.5) * 0.22;
  return new THREE.Vector3(arcX, heightY, spreadZ);
}

export const Citadel3DMap: React.FC<Props> = ({ onSelectWorld }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const { worldProgress, simulatedDaysOffset, soundEnabled } = useGameStore();
  const [hoveredWorld, setHoveredWorld] = useState<WorldDefinition | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;

  const camTargetRef = useRef({
    azimuth: 0.22,
    elevation: 0.42,
    distance: 21,
    lookX: 0,
  });

  const recommended = getNextRecommendedWorld(worldProgress);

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

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 360;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060a14, 0.022);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 160);

    // Lighting
    const ambient = new THREE.AmbientLight(0x88bbee, 0.9);
    scene.add(ambient);
    const keyLight = new THREE.PointLight(0x22d3ee, 42, 45);
    keyLight.position.set(-8, 12, 10);
    scene.add(keyLight);
    const warmLight = new THREE.PointLight(0xf59e0b, 35, 45);
    warmLight.position.set(10, 9, -8);
    scene.add(warmLight);
    const crimsonLight = new THREE.PointLight(0xf43f5e, 26, 35);
    crimsonLight.position.set(12, 4, 8);
    scene.add(crimsonLight);

    // Arcane floating base grid + concentric rings
    const gridHelper = new THREE.GridHelper(38, 38, 0x164e63, 0x0f1d33);
    gridHelper.position.y = -3.1;
    scene.add(gridHelper);

    const ringGeo = new THREE.RingGeometry(12.5, 12.68, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.22,
    });
    const outerRing = new THREE.Mesh(ringGeo, ringMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = -3.05;
    scene.add(outerRing);

    // Starfield / Arcane Data Particles
    const starCount = 320;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const palette = [new THREE.Color(0x22d3ee), new THREE.Color(0xf59e0b), new THREE.Color(0x10b981), new THREE.Color(0xa78bfa)];
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 44;
      starPositions[i * 3 + 1] = (Math.random() - 0.35) * 18;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 32;
      const c = palette[i % palette.length];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Build World 3D Crystals
    const posMap = new Map<WorldId, THREE.Vector3>();
    const clickableMeshes: THREE.Mesh[] = [];
    const nodeGroups: {
      world: WorldDefinition;
      group: THREE.Group;
      core: THREE.Mesh;
      halo: THREE.Mesh;
      baseY: number;
      phase: number;
      unlocked: boolean;
      isRec: boolean;
    }[] = [];

    for (let i = 0; i < ALL_WORLDS.length; i++) {
      const world = ALL_WORLDS[i];
      const pos = computeWorld3DPosition(world);
      posMap.set(world.id, pos);

      const unlocked = isWorldUnlocked(world, worldProgress);
      const prog = worldProgress[world.id];
      const cleared = Boolean(prog?.stage3Cleared);
      const isRec = recommended?.id === world.id;
      const rust = computeRustPercent(prog, Date.now(), simulatedDaysOffset);

      const group = new THREE.Group();
      group.position.copy(pos);

      let colorHex = 0x334155;
      let emissiveHex = 0x0f172a;
      if (!unlocked) {
        colorHex = 0x1e293b;
        emissiveHex = 0x090d16;
      } else if (world.isFogGauntlet) {
        colorHex = cleared ? 0x10b981 : 0xf43f5e;
        emissiveHex = cleared ? 0x065f46 : 0x9f1239;
      } else if (rust >= 15) {
        colorHex = 0xf97316;
        emissiveHex = 0x9a3412;
      } else if (cleared) {
        colorHex = 0x10b981;
        emissiveHex = 0x065f46;
      } else if (isRec) {
        colorHex = 0x22d3ee;
        emissiveHex = 0x0891b2;
      } else if (world.isOptionalPrologue) {
        colorHex = 0xf59e0b;
        emissiveHex = 0x92400e;
      } else {
        colorHex = 0x38bdf8;
        emissiveHex = 0x0e7490;
      }

      const geo = world.isFogGauntlet
        ? new THREE.TorusKnotGeometry(0.55, 0.16, 64, 10)
        : world.isOptionalPrologue
          ? new THREE.DodecahedronGeometry(0.62, 0)
          : new THREE.OctahedronGeometry(0.62, 0);

      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: emissiveHex,
        emissiveIntensity: isRec ? 1.3 : unlocked ? 0.75 : 0.2,
        roughness: 0.25,
        metalness: 0.7,
        flatShading: true,
      });

      const core = new THREE.Mesh(geo, mat);
      core.userData = { worldId: world.id, unlocked };
      clickableMeshes.push(core);
      group.add(core);

      // Wireframe cage
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({
          color: unlocked ? colorHex : 0x334155,
          transparent: true,
          opacity: unlocked ? 0.65 : 0.25,
        })
      );
      wire.scale.setScalar(1.06);
      core.add(wire);

      // Orbiting Halo Ring
      const haloGeo = new THREE.TorusGeometry(world.isFogGauntlet ? 1.05 : 0.92, 0.028, 8, 42);
      const haloMat = new THREE.MeshBasicMaterial({
        color: isRec ? 0x22d3ee : cleared ? 0xfbbf24 : world.isFogGauntlet ? 0xf43f5e : 0x38bdf8,
        transparent: true,
        opacity: isRec ? 0.9 : unlocked ? 0.45 : 0.1,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI / 2.2;
      group.add(halo);

      // Vertical tether beam down to floor grid
      const beamGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -0.7, 0),
        new THREE.Vector3(0, -3.1 - pos.y, 0),
      ]);
      const beam = new THREE.Line(
        beamGeo,
        new THREE.LineBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: unlocked ? 0.28 : 0.08,
        })
      );
      group.add(beam);

      scene.add(group);
      nodeGroups.push({
        world,
        group,
        core,
        halo,
        baseY: pos.y,
        phase: i * 0.55,
        unlocked,
        isRec,
      });
    }

    // Floating Hexagonal Act Island Platforms (Act 0 -> Act IV)
    const islandSpecs = [
      { x: -11.5, color: 0xf59e0b, r: 2.1 },
      { x: -5.4, color: 0x22d3ee, r: 4.1 },
      { x: 0.6, color: 0x10b981, r: 3.4 },
      { x: 6.5, color: 0xa78bfa, r: 3.4 },
      { x: 12.1, color: 0xf43f5e, r: 2.9 },
    ];
    for (const isl of islandSpecs) {
      const hexGeo = new THREE.CylinderGeometry(isl.r, isl.r * 0.78, 0.28, 6);
      const hexMat = new THREE.MeshStandardMaterial({
        color: 0x0b1324,
        emissive: isl.color,
        emissiveIntensity: 0.18,
        transparent: true,
        opacity: 0.72,
        metalness: 0.7,
        roughness: 0.3,
      });
      const platform = new THREE.Mesh(hexGeo, hexMat);
      platform.position.set(isl.x, -2.95, 0);
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(hexGeo),
        new THREE.LineBasicMaterial({ color: isl.color, transparent: true, opacity: 0.45 })
      );
      platform.add(edge);
      scene.add(platform);
    }

    // Prerequisite Energy Conduits + Animated Flowing Energy Pulse Orbs
    const pulseOrbs: { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; offset: number; speed: number }[] = [];
    const pulseGeo = new THREE.SphereGeometry(0.11, 8, 8);
    for (const world of ALL_WORLDS) {
      const toPos = posMap.get(world.id);
      if (!toPos) continue;
      for (const reqId of world.prerequisites) {
        const fromPos = posMap.get(reqId);
        if (!fromPos) continue;
        const mid = fromPos.clone().lerp(toPos, 0.5);
        mid.y += 0.65;
        const curve = new THREE.QuadraticBezierCurve3(fromPos, mid, toPos);
        const pts = curve.getPoints(20);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const active = Boolean(worldProgress[reqId]?.stage3Cleared);
        const lineMat = new THREE.LineBasicMaterial({
          color: active ? 0x10b981 : world.isFogGauntlet ? 0x9f1239 : 0x1e3a5f,
          transparent: true,
          opacity: active ? 0.8 : 0.35,
        });
        scene.add(new THREE.Line(lineGeo, lineMat));
        if (active) {
          const orb = new THREE.Mesh(
            pulseGeo,
            new THREE.MeshBasicMaterial({ color: world.isFogGauntlet ? 0xf43f5e : 0x34d399 })
          );
          scene.add(orb);
          pulseOrbs.push({ mesh: orb, curve, offset: Math.random(), speed: 0.25 + Math.random() * 0.15 });
        }
      }
    }

    // Orbit Drag + Raycasting Interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    let dragging = false;
    let movedDist = 0;
    let prevX = 0;
    let prevY = 0;
    let hoveredId: WorldId | null = null;

    const currentCam = { ...camTargetRef.current };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      movedDist = 0;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (dragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        movedDist += Math.hypot(dx, dy);
        prevX = e.clientX;
        prevY = e.clientY;
        camTargetRef.current.azimuth -= dx * 0.007;
        camTargetRef.current.elevation = Math.max(
          0.12,
          Math.min(1.15, camTargetRef.current.elevation + dy * 0.006)
        );
        setAutoRotate(false);
      }
    };

    const onPointerUp = () => {
      if (dragging && movedDist < 6) {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const { worldId, unlocked } = hits[0].object.userData as {
            worldId: WorldId;
            unlocked: boolean;
          };
          if (unlocked) {
            sfx.click(soundEnabled);
            onSelectWorld(worldId);
          } else {
            sfx.error(soundEnabled);
          }
        }
      }
      dragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camTargetRef.current.distance = Math.max(
        11,
        Math.min(32, camTargetRef.current.distance + e.deltaY * 0.012)
      );
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation Loop
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (autoRotateRef.current && !dragging) {
        camTargetRef.current.azimuth += 0.0018;
      }

      // Smooth camera interpolation
      currentCam.azimuth += (camTargetRef.current.azimuth - currentCam.azimuth) * 0.08;
      currentCam.elevation += (camTargetRef.current.elevation - currentCam.elevation) * 0.08;
      currentCam.distance += (camTargetRef.current.distance - currentCam.distance) * 0.08;
      currentCam.lookX += (camTargetRef.current.lookX - currentCam.lookX) * 0.08;

      const r = currentCam.distance;
      camera.position.set(
        currentCam.lookX + r * Math.sin(currentCam.azimuth) * Math.cos(currentCam.elevation),
        r * Math.sin(currentCam.elevation) + 1.2,
        r * Math.cos(currentCam.azimuth) * Math.cos(currentCam.elevation)
      );
      camera.lookAt(currentCam.lookX, 0.2, 0);

      // Raycast hover
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const nextHoveredId =
        hits.length > 0 ? ((hits[0].object.userData as { worldId: WorldId }).worldId) : null;
      if (nextHoveredId !== hoveredId) {
        hoveredId = nextHoveredId;
        const found = ALL_WORLDS.find((w) => w.id === nextHoveredId) || null;
        setHoveredWorld(found);
        renderer.domElement.style.cursor = found ? 'pointer' : dragging ? 'grabbing' : 'grab';
      }

      // Animate crystals, rings, and stars
      for (const item of nodeGroups) {
        const isHov = item.world.id === hoveredId;
        item.group.position.y = item.baseY + Math.sin(t * 1.6 + item.phase) * 0.16;
        item.core.rotation.y = t * (item.world.isFogGauntlet ? 0.9 : 0.55) + item.phase;
        item.core.rotation.x = Math.sin(t * 0.6 + item.phase) * 0.22;
        item.halo.rotation.z = t * (item.isRec ? 1.8 : 0.7);
        const targetScale = isHov ? 1.32 : item.isRec ? 1.12 + Math.sin(t * 4) * 0.06 : 1.0;
        item.core.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.14);
      }

      stars.rotation.y = t * 0.025;
      outerRing.rotation.z = -t * 0.08;

      for (const po of pulseOrbs) {
        const u = (t * po.speed + po.offset) % 1;
        po.mesh.position.copy(po.curve.getPoint(u));
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [worldProgress, simulatedDaysOffset, recommended?.id, onSelectWorld, soundEnabled]);

  const focusAct = (lookX: number, dist: number) => {
    setAutoRotate(false);
    camTargetRef.current.lookX = lookX;
    camTargetRef.current.distance = dist;
    camTargetRef.current.azimuth = 0.15;
    camTargetRef.current.elevation = 0.38;
  };

  if (webglError) {
    return null;
  }

  return (
    <div className="arcane-panel relative overflow-hidden rounded-2xl border border-cyan-500/30">
      {/* Top Floating Controls */}
      <div className="pointer-events-none absolute left-4 right-4 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-[#060a14]/80 px-3 py-1.5 backdrop-blur-md">
          <Compass className="h-4 w-4 text-cyan-400" />
          <span className="font-display text-xs font-bold tracking-wider text-cyan-100">
            3D ARCANE CITADEL
          </span>
          <span className="hidden sm:inline text-[10px] text-slate-400">
            • Drag to orbit • Scroll to zoom • Click any glowing crystal
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-[#060a14]/80 p-1 backdrop-blur-md text-[11px] font-semibold">
          {[
            { label: 'All', x: 0, d: 21 },
            { label: 'Act 0–I', x: -7.2, d: 13.5 },
            { label: 'Act II', x: 0.4, d: 13 },
            { label: 'Act III', x: 6.2, d: 13 },
            { label: 'Act IV', x: 11.5, d: 13 },
          ].map((preset) => (
            <button
              key={preset.label}
              onClick={() => focusAct(preset.x, preset.d)}
              className="rounded-lg px-2 py-1 text-slate-300 hover:bg-cyan-500/20 hover:text-cyan-200 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
          <button
            onClick={() => setAutoRotate((v) => !v)}
            title="Toggle Auto-Orbit"
            className={`rounded-lg p-1 cursor-pointer ${
              autoRotate ? 'bg-cyan-500/25 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Three.js Canvas Mount */}
      <div ref={mountRef} className="h-[340px] sm:h-[380px] w-full select-none" />

      {/* Bottom Hover Inspector HUD */}
      <div className="pointer-events-none absolute bottom-3 left-4 right-4 z-10 flex flex-wrap items-end justify-between gap-3">
        {hoveredWorld ? (
          <div className="rounded-xl border border-cyan-400/50 bg-[#060b16]/90 px-4 py-2.5 backdrop-blur-md arcane-glow-cyan">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold text-slate-100">
                {hoveredWorld.name}
              </span>
              {!isWorldUnlocked(hoveredWorld, worldProgress) ? (
                <span className="flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                  <Lock className="h-3 w-3" /> Locked
                </span>
              ) : (
                <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200">
                  CLICK TO ENTER
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-300">
              <span>Boss: {hoveredWorld.boss.problemTitle}</span>
              <span className="flex items-center gap-0.5 text-amber-300">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`h-3 w-3 ${
                      (worldProgress[hoveredWorld.id]?.stars || 0) >= s
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800/80 bg-[#060b16]/75 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-md flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-cyan-400" /> Next Target
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Mastered
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-500" /> Fog Gauntlet
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Act 0 Forge
            </span>
          </div>
        )}

        {recommended && (
          <button
            onClick={() => {
              sfx.click(soundEnabled);
              onSelectWorld(recommended.id);
            }}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-cyan-500/25 px-3.5 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-500/35 backdrop-blur-md cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" /> Warp to {recommended.name}
          </button>
        )}
      </div>
    </div>
  );
};

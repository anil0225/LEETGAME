import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles } from 'lucide-react';
import { VisualPuzzleConfig, VisualSyncState } from '../../types/game';
import { useGameStore } from '../../store/gameStore';
import { createArcanePipeline, neonCoreMat, obsidianArmorMat } from './arcanePipeline';
import { buildCrystalPillar, buildPointerBeacon } from './arcaneSculptures';

interface Props {
  config: VisualPuzzleConfig;
  solved: boolean;
  syncState?: VisualSyncState;
}

export const VisualLab3DStage: React.FC<Props> = ({ config, solved, syncState }) => {
  const fxQuality = useGameStore((s) => s.fxQuality || 'ultra');
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const solvedRef = useRef(solved);
  solvedRef.current = solved;
  const syncRef = useRef<VisualSyncState | undefined>(syncState);
  syncRef.current = syncState;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const pipe = createArcanePipeline(container, {
      fov: 40,
      fxQuality,
      bloomStrength: 0.32,
      bloomRadius: 0.35,
      bloomThreshold: 0.76,
      fogDensity: 0.022,
    });
    if (!pipe) {
      setWebglError(true);
      return;
    }

    const { scene, camera } = pipe;
    camera.position.set(0, 4.3, 9.6);
    camera.lookAt(0, 0.35, 0);

    scene.add(new THREE.AmbientLight(0x94c5ff, 0.55));
    const l1 = new THREE.PointLight(0x22d3ee, 34, 30);
    l1.position.set(-5, 6, 5);
    scene.add(l1);
    const l2 = new THREE.PointLight(0xf59e0b, 28, 30);
    l2.position.set(5, 5, 4);
    scene.add(l2);

    const floor = new THREE.GridHelper(24, 24, 0x164e63, 0x0b1526);
    floor.position.y = -1.5;
    scene.add(floor);

    const diorama = new THREE.Group();
    scene.add(diorama);

    const animatedObjects: {
      group: THREE.Object3D;
      mat: THREE.MeshStandardMaterial;
      cap?: THREE.Mesh;
      baseColor: number;
      baseY: number;
      topY: number;
      xPos: number;
      phase: number;
      index: number;
      spin?: boolean;
    }[] = [];

    // Hovering 3D Pointer Beacons for active L / R / mid indices
    const beacons = [buildPointerBeacon(0xf59e0b), buildPointerBeacon(0x22d3ee)];
    beacons.forEach((b) => {
      b.visible = false;
      diorama.add(b);
    });

    if (config.engine === 'linear-rail' || config.engine === 'dp-table') {
      const vals = config.engine === 'linear-rail' ? config.array : config.values || [2, 7, 9, 3, 1, 8];
      const maxVal = Math.max(1, ...vals.map((v) => Math.abs(v)));
      const spacing = Math.min(1.28, 9.2 / Math.max(1, vals.length));
      vals.forEach((v, i) => {
        const h = 0.55 + (Math.abs(v) / maxVal) * 2.15;
        const baseColor = config.engine === 'dp-table' ? 0xa78bfa : i % 2 === 0 ? 0x22d3ee : 0x38bdf8;
        const { group, crystalMat, cap } = buildCrystalPillar(h, baseColor);
        const x = (i - (vals.length - 1) / 2) * spacing;
        group.position.set(x, -1.5, 0);
        diorama.add(group);
        animatedObjects.push({
          group,
          mat: crystalMat,
          cap,
          baseColor,
          baseY: -1.5,
          topY: -1.5 + h + 0.95,
          xPos: x,
          phase: i * 0.6,
          index: i,
        });
      });
    } else if (config.engine === 'container-tray') {
      const vals = config.stream;
      const maxVal = Math.max(1, ...vals);
      vals.forEach((v, i) => {
        const radius = 0.36 + (v / maxVal) * 0.52;
        const baseColor = i % 2 === 0 ? 0xf59e0b : 0x22d3ee;
        const mat = neonCoreMat(baseColor, 1.35);
        const geo =
          config.mode === 'heap-kth-largest'
            ? new THREE.OctahedronGeometry(radius, 0)
            : new THREE.TorusGeometry(radius, 0.14, 10, 28);
        const m = new THREE.Mesh(geo, mat);
        const x = (i - (vals.length - 1) / 2) * 1.48;
        m.position.set(x, 0.15, 0);
        diorama.add(m);
        animatedObjects.push({
          group: m,
          mat,
          baseColor,
          baseY: 0.15,
          topY: 1.15,
          xPos: x,
          phase: i * 0.7,
          index: i,
          spin: true,
        });
      });
    } else if (config.engine === 'graph-grid' && config.grid) {
      const { rows, cols, walls, start, goal } = config.grid;
      const wallSet = new Set(walls.map(([r, c]) => `${r},${c}`));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isWall = wallSet.has(`${r},${c}`);
          const isStart = start[0] === r && start[1] === c;
          const isGoal = goal[0] === r && goal[1] === c;
          const h = isWall ? 1.25 : 0.25;
          const baseColor = isWall ? 0x162038 : isGoal ? 0x10b981 : isStart ? 0xf59e0b : 0x0e7490;
          const mat = isWall ? obsidianArmorMat(0x162038) : neonCoreMat(baseColor, isGoal || isStart ? 1.6 : 0.7);
          const tile = new THREE.Mesh(new THREE.BoxGeometry(0.86, h, 0.86), mat);
          const x = (c - (cols - 1) / 2) * 1.05;
          const z = (r - (rows - 1) / 2) * 1.05;
          tile.position.set(x, -1.4 + h / 2, z);
          diorama.add(tile);
          if (isGoal || isStart) {
            animatedObjects.push({
              group: tile,
              mat,
              baseColor,
              baseY: -1.4 + h / 2,
              topY: 0.2,
              xPos: x,
              phase: r + c,
              index: r * cols + c,
            });
          }
        }
      }
    } else {
      const count = 7;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const r = i === 0 ? 0 : 2.65;
        const p = new THREE.Vector3(
          Math.cos(angle) * r,
          i === 0 ? 0.7 : -0.15 + Math.sin(angle * 2) * 0.4,
          Math.sin(angle) * r * 0.6
        );
        pts.push(p);
        const baseColor = i === 0 ? 0xf59e0b : i % 2 === 0 ? 0x22d3ee : 0x10b981;
        const mat = neonCoreMat(baseColor, 1.5);
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(i === 0 ? 0.52 : 0.36, 0), mat);
        m.position.copy(p);
        diorama.add(m);
        animatedObjects.push({
          group: m,
          mat,
          baseColor,
          baseY: p.y,
          topY: p.y + 0.8,
          xPos: p.x,
          phase: i * 0.8,
          index: i,
          spin: true,
        });
      }
      for (let i = 1; i < pts.length; i++) {
        diorama.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([pts[0], pts[i]]),
            new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5 })
          )
        );
      }
    }

    const onResize = () => {
      if (!container) return;
      pipe.resize(container.clientWidth || 860, container.clientHeight || 165);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const isSolved = solvedRef.current;
      const sync = syncRef.current;

      diorama.rotation.y = Math.sin(t * 0.32) * 0.24 + (isSolved ? t * 0.35 : 0);

      const activeIndices = sync?.activeIndices || [];
      beacons.forEach((b, bi) => {
        const targetIdx = activeIndices[bi];
        const targetObj =
          targetIdx !== undefined ? animatedObjects.find((o) => o.index === targetIdx) : undefined;
        if (targetObj && !isSolved) {
          b.visible = true;
          b.position.x += (targetObj.xPos - b.position.x) * 0.2;
          b.position.y = targetObj.topY + 0.45 + Math.sin(t * 5 + bi) * 0.12;
          b.rotation.y = t * 2.5;
        } else {
          b.visible = false;
        }
      });

      for (const obj of animatedObjects) {
        const isActive = activeIndices.includes(obj.index);
        const inWindow =
          sync?.windowRange != null &&
          obj.index >= sync.windowRange[0] &&
          obj.index <= sync.windowRange[1];

        const lift = isActive ? 0.48 : inWindow ? 0.22 : 0;
        const targetY =
          obj.baseY + lift + Math.sin(t * (isSolved ? 4.2 : 1.8) + obj.phase) * (isSolved ? 0.18 : 0.05);
        obj.group.position.y += (targetY - obj.group.position.y) * 0.16;

        const targetColor = isSolved
          ? 0x10b981
          : isActive && sync?.highlightMode === 'error'
            ? 0xf43f5e
            : isActive
              ? 0xf59e0b
              : inWindow
                ? 0x10b981
                : obj.baseColor;
        obj.mat.color.setHex(targetColor);
        obj.mat.emissive.setHex(targetColor);
        obj.mat.emissiveIntensity = isActive ? 1.85 : inWindow ? 1.35 : 0.85;

        if (obj.cap) {
          obj.cap.rotation.y = t * (isActive ? 4.5 : 1.6) + obj.phase;
        }
        if (obj.spin) {
          obj.group.rotation.y = t * (isSolved ? 2.4 : isActive ? 2.8 : 0.9) + obj.phase;
        }
      }

      l1.color.setHex(isSolved ? 0x10b981 : sync?.highlightMode === 'error' ? 0xf43f5e : 0x22d3ee);
      l2.color.setHex(isSolved ? 0xfbbf24 : 0xf59e0b);

      pipe.render();
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      pipe.dispose();
    };
  }, [config, fxQuality]);

  if (webglError) return null;

  return (
    <div className="arcane-panel relative overflow-hidden rounded-2xl border border-cyan-500/20">
      <div className="pointer-events-none absolute left-3 top-2.5 z-10 flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-[#060a14]/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300 backdrop-blur-md">
        <Sparkles className="h-3 w-3" />
        3D Crystal Monoliths {solved ? '— SYNCHRONIZED ★' : '— LIVE POINTER BEACONS'}
      </div>
      <div ref={mountRef} className="h-[155px] sm:h-[175px] w-full" />
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles } from 'lucide-react';
import { VisualPuzzleConfig, VisualSyncState } from '../../types/game';

interface Props {
  config: VisualPuzzleConfig;
  solved: boolean;
  syncState?: VisualSyncState;
}

export const VisualLab3DStage: React.FC<Props> = ({ config, solved, syncState }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const solvedRef = useRef(solved);
  solvedRef.current = solved;
  const syncRef = useRef<VisualSyncState | undefined>(syncState);
  syncRef.current = syncState;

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
    const height = container.clientHeight || 165;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(0, 4.2, 9.2);
    camera.lookAt(0, 0.3, 0);

    scene.add(new THREE.AmbientLight(0x94c5ff, 0.95));
    const l1 = new THREE.PointLight(0x22d3ee, 28, 30);
    l1.position.set(-5, 6, 5);
    scene.add(l1);
    const l2 = new THREE.PointLight(0xf59e0b, 24, 30);
    l2.position.set(5, 5, 4);
    scene.add(l2);

    const floor = new THREE.GridHelper(22, 22, 0x164e63, 0x0b1526);
    floor.position.y = -1.5;
    scene.add(floor);

    const diorama = new THREE.Group();
    scene.add(diorama);

    const animatedObjects: {
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      baseColor: number;
      baseY: number;
      phase: number;
      index: number;
      spin?: boolean;
    }[] = [];

    if (config.engine === 'linear-rail' || config.engine === 'dp-table') {
      const vals = config.engine === 'linear-rail' ? config.array : config.values || [2, 7, 9, 3, 1, 8];
      const maxVal = Math.max(1, ...vals.map((v) => Math.abs(v)));
      const spacing = Math.min(1.25, 8.8 / Math.max(1, vals.length));
      vals.forEach((v, i) => {
        const h = 0.55 + (Math.abs(v) / maxVal) * 2.2;
        const geo = new THREE.BoxGeometry(0.62, h, 0.62);
        const baseColor = config.engine === 'dp-table' ? 0xa78bfa : i % 2 === 0 ? 0x22d3ee : 0x38bdf8;
        const mat = new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: 0.45,
          metalness: 0.65,
          roughness: 0.25,
        });
        const pillar = new THREE.Mesh(geo, mat);
        const x = (i - (vals.length - 1) / 2) * spacing;
        const y = -1.5 + h / 2;
        pillar.position.set(x, y, 0);
        const wire = new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.4 })
        );
        pillar.add(wire);
        diorama.add(pillar);
        animatedObjects.push({ mesh: pillar, mat, baseColor, baseY: y, phase: i * 0.6, index: i });
      });
    } else if (config.engine === 'container-tray') {
      const vals = config.stream;
      const maxVal = Math.max(1, ...vals);
      vals.forEach((v, i) => {
        const radius = 0.35 + (v / maxVal) * 0.55;
        const geo =
          config.mode === 'heap-kth-largest'
            ? new THREE.ConeGeometry(radius, 0.7, 6)
            : new THREE.TorusGeometry(radius, 0.14, 10, 28);
        const baseColor = i % 2 === 0 ? 0xf59e0b : 0x22d3ee;
        const mat = new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: 0.5,
          metalness: 0.7,
          roughness: 0.2,
          flatShading: true,
        });
        const m = new THREE.Mesh(geo, mat);
        const x = (i - (vals.length - 1) / 2) * 1.45;
        m.position.set(x, 0.1, 0);
        diorama.add(m);
        animatedObjects.push({ mesh: m, mat, baseColor, baseY: 0.1, phase: i * 0.7, index: i, spin: true });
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
          const geo = new THREE.BoxGeometry(0.86, h, 0.86);
          const baseColor = isWall ? 0x1e293b : isGoal ? 0x10b981 : isStart ? 0xf59e0b : 0x0e7490;
          const mat = new THREE.MeshStandardMaterial({
            color: baseColor,
            emissive: baseColor,
            emissiveIntensity: isGoal || isStart ? 1.0 : isWall ? 0.1 : 0.35,
            roughness: 0.3,
            metalness: 0.6,
          });
          const tile = new THREE.Mesh(geo, mat);
          const x = (c - (cols - 1) / 2) * 1.05;
          const z = (r - (rows - 1) / 2) * 1.05;
          tile.position.set(x, -1.4 + h / 2, z);
          diorama.add(tile);
          if (isGoal || isStart) {
            animatedObjects.push({ mesh: tile, mat, baseColor, baseY: -1.4 + h / 2, phase: r + c, index: r * cols + c });
          }
        }
      }
    } else {
      const count = 7;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const r = i === 0 ? 0 : 2.6;
        const p = new THREE.Vector3(
          Math.cos(angle) * r,
          i === 0 ? 0.7 : -0.2 + Math.sin(angle * 2) * 0.4,
          Math.sin(angle) * r * 0.6
        );
        pts.push(p);
        const geo = new THREE.OctahedronGeometry(i === 0 ? 0.55 : 0.38, 0);
        const baseColor = i === 0 ? 0xf59e0b : i % 2 === 0 ? 0x22d3ee : 0x10b981;
        const mat = new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: 0.65,
          metalness: 0.7,
          roughness: 0.2,
          flatShading: true,
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(p);
        diorama.add(m);
        animatedObjects.push({ mesh: m, mat, baseColor, baseY: p.y, phase: i * 0.8, index: i, spin: true });
      }
      for (let i = 1; i < pts.length; i++) {
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([pts[0], pts[i]]),
          new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45 })
        );
        diorama.add(line);
      }
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 860;
      const h = container.clientHeight || 165;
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
      const isSolved = solvedRef.current;
      const sync = syncRef.current;

      diorama.rotation.y = Math.sin(t * 0.35) * 0.28 + (isSolved ? t * 0.4 : 0);

      for (const obj of animatedObjects) {
        const isActive = sync?.activeIndices?.includes(obj.index);
        const inWindow =
          sync?.windowRange != null &&
          obj.index >= sync.windowRange[0] &&
          obj.index <= sync.windowRange[1];

        const lift = isActive ? 0.55 : inWindow ? 0.24 : 0;
        const targetY = obj.baseY + lift + Math.sin(t * (isSolved ? 4.5 : 2.0) + obj.phase) * (isSolved ? 0.22 : 0.08);
        obj.mesh.position.y += (targetY - obj.mesh.position.y) * 0.16;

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
        obj.mat.emissiveIntensity = isActive ? 1.25 : inWindow ? 0.85 : 0.45;

        if (obj.spin) {
          obj.mesh.rotation.y = t * (isSolved ? 2.4 : isActive ? 2.8 : 0.9) + obj.phase;
        }
      }

      l1.color.setHex(isSolved ? 0x10b981 : sync?.highlightMode === 'error' ? 0xf43f5e : 0x22d3ee);
      l2.color.setHex(isSolved ? 0xfbbf24 : 0xf59e0b);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [config]);

  if (webglError) return null;

  return (
    <div className="arcane-panel relative overflow-hidden rounded-2xl border border-cyan-500/20">
      <div className="pointer-events-none absolute left-3 top-2.5 z-10 flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-[#060a14]/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300 backdrop-blur-md">
        <Sparkles className="h-3 w-3" />
        3D Data Hologram {solved ? '— SYNCHRONIZED ★' : '— LIVE POINTER SYNC'}
      </div>
      <div ref={mountRef} className="h-[145px] sm:h-[165px] w-full" />
    </div>
  );
};

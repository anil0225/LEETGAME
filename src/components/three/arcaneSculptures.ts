import * as THREE from 'three';
import { SigilSkinId, WorldDefinition } from '../../types/game';
import { arcaneGoldMat, neonCoreMat, obsidianArmorMat } from './arcanePipeline';

export type BossArchetype =
  | 'golem'
  | 'serpent'
  | 'astrolabe'
  | 'treewarden'
  | 'weaver'
  | 'sovereign';

export interface AnimatedRig {
  group: THREE.Group;
  update: (t: number, opts?: { casting?: boolean; impact?: number; victory?: boolean }) => void;
  setCrimsonFlash?: (intensity: number) => void;
}

export function getBossArchetype(world: WorldDefinition): BossArchetype {
  if (world.isFogGauntlet || world.id === 'dp-1d-2d' || world.id === 'bits-adv-dp') return 'sovereign';
  if (world.id === 'two-pointers' || world.id === 'sliding-window' || world.id === 'linked-lists') return 'serpent';
  if (world.id === 'stacks-monotonic' || world.id === 'binary-search' || world.id === 'heaps') return 'astrolabe';
  if (world.id === 'trees' || world.id === 'tries') return 'treewarden';
  if (world.id === 'graphs' || world.id === 'shortest-paths' || world.id === 'backtracking') return 'weaver';
  return 'golem';
}

// ================= 1. ARTICULATED PLAYER RUNESMITH GUARDIAN =================

export function buildRunesmithHero(skin: SigilSkinId = 'initiate'): AnimatedRig {
  const group = new THREE.Group();
  const accentHex =
    skin === 'grand-cipher'
      ? 0xfbbf24
      : skin === 'aether-torus'
        ? 0xa78bfa
        : skin === 'yggdrasil-crown'
          ? 0x10b981
          : 0x22d3ee;

  const armor = obsidianArmorMat(0x131d33);
  const gold = arcaneGoldMat();
  const glow = neonCoreMat(accentHex, 2.0);
  const eyeMat = neonCoreMat(0x67e8f9, 2.4);

  // Tapered armored torso + lower mantle
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.22, 0.72, 6), armor);
  torso.position.y = 0.0;
  group.add(torso);

  const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.62, 6, 1, true), armor);
  mantle.position.y = -0.58;
  mantle.rotation.y = Math.PI / 6;
  group.add(mantle);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 6), gold);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.32;
  group.add(belt);

  // Radiant Runic Heart Core
  const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glow);
  heart.position.set(0.26, 0.06, 0);
  group.add(heart);

  // Hooded Visor Head (facing +X toward Boss)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0);
  const helmet = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), armor);
  helmet.scale.set(1.05, 1.15, 0.95);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 4), gold);
  crest.position.set(-0.04, 0.26, 0);
  crest.rotation.z = 0.25;
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.09), eyeMat);
  eyeL.position.set(0.22, 0.02, 0.09);
  const eyeR = eyeL.clone();
  eyeR.position.z = -0.09;
  headGroup.add(helmet, crest, eyeL, eyeR);
  group.add(headGroup);

  // Hovering Shoulder Pauldrons
  const pauldronGeo = new THREE.ConeGeometry(0.22, 0.36, 4);
  const pauldronL = new THREE.Mesh(pauldronGeo, armor);
  pauldronL.position.set(0, 0.34, 0.5);
  pauldronL.rotation.x = 0.55;
  const pauldronR = new THREE.Mesh(pauldronGeo, armor);
  pauldronR.position.set(0, 0.34, -0.5);
  pauldronR.rotation.x = -0.55;
  group.add(pauldronL, pauldronR);

  // Articulated Hovering Hands + Arcane Crystal Staff
  const handR = new THREE.Group();
  handR.position.set(0.52, -0.05, 0.42);
  const gauntletR = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), gold);
  const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 1.35, 6), armor);
  staffShaft.rotation.z = -0.25;
  const staffOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glow);
  staffOrb.position.set(0.17, 0.72, 0);
  const staffRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 20), gold);
  staffRing.position.copy(staffOrb.position);
  handR.add(gauntletR, staffShaft, staffOrb, staffRing);
  group.add(handR);

  const handL = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), gold);
  handL.position.set(0.45, -0.08, -0.44);
  group.add(handL);

  // Back Halo / Skin Evolution Wings
  const backGroup = new THREE.Group();
  backGroup.position.set(-0.32, 0.2, 0);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 8, 36), neonCoreMat(accentHex, 1.4));
  halo.rotation.y = Math.PI / 2;
  backGroup.add(halo);

  const wings: THREE.Mesh[] = [];
  if (skin === 'prism-weaver' || skin === 'grand-cipher') {
    const wingCount = skin === 'grand-cipher' ? 6 : 2;
    const wingMat = neonCoreMat(skin === 'grand-cipher' ? 0xfbbf24 : 0x22d3ee, 1.6);
    for (let i = 0; i < wingCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const tier = Math.floor(i / 2);
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.95 - tier * 0.14, 4), wingMat);
      blade.position.set(-0.1, 0.25 - tier * 0.28, side * (0.58 + tier * 0.12));
      blade.rotation.x = side * (0.95 + tier * 0.25);
      blade.rotation.z = 0.25;
      backGroup.add(blade);
      wings.push(blade);
    }
  } else if (skin === 'yggdrasil-crown' || skin === 'aether-torus') {
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.03, 8, 36), gold);
    outerRing.rotation.y = Math.PI / 2;
    backGroup.add(outerRing);
  }
  group.add(backGroup);

  return {
    group,
    update: (t, opts = {}) => {
      const casting = Boolean(opts.casting);
      const victory = Boolean(opts.victory);
      group.position.y = Math.sin(t * 2.2) * 0.14 + (victory ? 0.25 : 0);
      headGroup.rotation.z = Math.sin(t * 1.4) * 0.06;
      heart.rotation.y = t * (casting ? 6 : 2.2);
      staffOrb.rotation.y = t * (casting ? 8 : 2.5);
      staffRing.rotation.x = t * 2.4;
      halo.rotation.z = t * (casting ? 3.5 : 0.9);

      // Lunge hands forward when casting spell!
      const targetHandX = casting ? 0.95 : 0.52;
      const targetHandY = victory ? 0.42 : casting ? 0.15 : -0.05 + Math.sin(t * 2.8) * 0.08;
      handR.position.x += (targetHandX - handR.position.x) * 0.18;
      handR.position.y += (targetHandY - handR.position.y) * 0.18;
      handL.position.x += ((casting ? 0.82 : 0.45) - handL.position.x) * 0.18;
      handL.position.y += ((victory ? 0.36 : -0.08 + Math.cos(t * 2.8) * 0.08) - handL.position.y) * 0.18;

      wings.forEach((w, idx) => {
        const side = idx % 2 === 0 ? 1 : -1;
        w.rotation.y = Math.sin(t * (casting ? 7 : 2.4) + idx) * 0.22 * side;
      });
    },
  };
}

// ================= 2. ORBITING BIT SYNTAX FAMILIAR =================

export function buildBitFamiliar(): AnimatedRig {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), obsidianArmorMat(0x16324f));
  const eyeMat = neonCoreMat(0x38bdf8, 2.5);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
  eyeL.position.set(0.2, 0.03, 0.075);
  const eyeR = eyeL.clone();
  eyeR.position.z = -0.075;

  const wingMat = neonCoreMat(0xf59e0b, 1.8);
  const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 3), wingMat);
  wingL.position.set(-0.04, 0.08, 0.3);
  wingL.rotation.x = 1.15;
  const wingR = wingL.clone();
  wingR.position.z = -0.3;
  wingR.rotation.x = -1.15;

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.018, 6, 28), neonCoreMat(0x22d3ee, 1.5));
  ring.rotation.x = Math.PI / 2.4;

  group.add(body, eyeL, eyeR, wingL, wingR, ring);

  return {
    group,
    update: (t, opts = {}) => {
      const excited = Boolean(opts.casting || opts.victory);
      wingL.rotation.z = Math.sin(t * (excited ? 18 : 9)) * 0.45;
      wingR.rotation.z = -wingL.rotation.z;
      ring.rotation.z = t * (excited ? 4.5 : 1.6);
      group.rotation.y = Math.sin(t * 1.8) * 0.25 + (opts.victory ? t * 4 : 0);
    },
  };
}

// ================= 3. SIX DISTINCT ARTICULATED BOSS ARCHETYPES =================

export function buildBossConstruct(archetype: BossArchetype, accentHex: number): AnimatedRig {
  const group = new THREE.Group();
  const armor = obsidianArmorMat(0x12192b);
  const gold = arcaneGoldMat();
  const coreMat = neonCoreMat(accentHex, 1.9);
  const eyeMat = neonCoreMat(archetype === 'sovereign' ? 0xf43f5e : 0xfbbf24, 2.5);
  const flashMaterials: THREE.MeshStandardMaterial[] = [coreMat];

  let updateFn: (t: number, opts?: { casting?: boolean; impact?: number; victory?: boolean }) => void = () => {};

  if (archetype === 'golem') {
    // TITAN GOLEM: Broad obsidian torso, glowing chest furnace, crowned visor head, hovering pauldrons & gauntlets
    const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 0), armor);
    chest.scale.set(0.95, 1.15, 1.15);
    const furnace = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMat);
    furnace.position.set(-0.62, 0.08, 0);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 6, 6), gold);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.62;

    const head = new THREE.Group();
    head.position.set(-0.1, 1.08, 0);
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.56), armor);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 4), gold);
    hornL.position.set(0, 0.34, 0.24);
    hornL.rotation.x = 0.35;
    const hornR = hornL.clone();
    hornR.position.z = -0.24;
    hornR.rotation.x = -0.35;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.42), eyeMat);
    visor.position.set(-0.26, 0.02, 0);
    head.add(helm, hornL, hornR, visor);

    const pauldronL = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), armor);
    pauldronL.position.set(0.05, 0.58, 1.15);
    const pauldronR = pauldronL.clone();
    pauldronR.position.z = -1.15;

    const fistL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), gold);
    fistL.position.set(-0.75, -0.35, 1.18);
    const fistR = fistL.clone();
    fistR.position.z = -1.18;

    group.add(chest, furnace, collar, head, pauldronL, pauldronR, fistL, fistR);

    updateFn = (t, opts = {}) => {
      const imp = opts.impact || 0;
      group.position.y = Math.sin(t * 1.8) * 0.16;
      furnace.rotation.y = t * 2.4;
      furnace.rotation.x = t * 1.6;
      head.rotation.y = Math.sin(t * 1.1) * 0.15;
      pauldronL.position.y = 0.58 + Math.sin(t * 2.2) * 0.09;
      pauldronR.position.y = 0.58 + Math.cos(t * 2.2) * 0.09;
      fistL.position.x = -0.75 - imp * 0.85 + Math.sin(t * 2.6) * 0.1;
      fistR.position.x = -0.75 - imp * 0.85 + Math.cos(t * 2.6) * 0.1;
      fistL.rotation.z = t * 1.2;
      fistR.rotation.z = -t * 1.2;
    };
  } else if (archetype === 'serpent') {
    // PRISM WYRM: 8 undulating crystal body segments + horned dragon head + dorsal spines
    const segments: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.Group();
      const s = 1 - i * 0.09;
      const body = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.48 * s, 0),
        i % 2 === 0 ? armor : coreMat
      );
      body.scale.set(1.25, 0.9, 0.9);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.1 * s, 0.45 * s, 3), gold);
      fin.position.y = 0.42 * s;
      seg.add(body, fin);

      if (i === 0) {
        // Crowned Serpent Head facing -X
        const snout = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.78, 5), armor);
        snout.rotation.z = Math.PI / 2;
        snout.position.x = -0.45;
        const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.08), eyeMat);
        eyeL.position.set(-0.34, 0.12, 0.22);
        const eyeR = eyeL.clone();
        eyeR.position.z = -0.22;
        const crestL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 4), gold);
        crestL.position.set(0.08, 0.36, 0.2);
        crestL.rotation.z = -0.6;
        const crestR = crestL.clone();
        crestR.position.z = -0.2;
        seg.add(snout, eyeL, eyeR, crestL, crestR);
      }

      group.add(seg);
      segments.push(seg);
    }

    updateFn = (t, opts = {}) => {
      const imp = opts.impact || 0;
      segments.forEach((seg, i) => {
        const phase = t * 3.1 - i * 0.58;
        seg.position.set(
          -0.65 + i * 0.34 - (i === 0 ? imp * 0.65 : 0),
          Math.sin(phase) * 0.52,
          Math.cos(phase * 0.85) * 0.65
        );
        seg.rotation.z = Math.cos(phase) * 0.28;
        seg.rotation.y = Math.sin(phase * 0.85) * 0.25;
      });
    };
  } else if (archetype === 'astrolabe') {
    // GYRO-SPIRE ASTROLABE: 3 nested counter-rotating golden gimbal rings + levitating diamond Eye Core
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.075, 8, 36), gold);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.065, 8, 32), armor);
    const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 28), coreMat);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMat);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), eyeMat);
    pupil.position.x = -0.34;
    core.add(pupil);

    // 4 Floating Spire Blades around the gimbal
    const blades: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 4), armor);
      b.position.set(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0);
      b.rotation.z = a - Math.PI / 2;
      r1.add(b);
      blades.push(b);
    }
    group.add(r1, r2, r3, core);

    updateFn = (t, opts = {}) => {
      const boost = 1 + (opts.impact || 0) * 3;
      group.position.y = Math.sin(t * 2) * 0.16;
      r1.rotation.z = t * 0.7 * boost;
      r1.rotation.y = Math.sin(t * 0.6) * 0.35;
      r2.rotation.x = t * 1.15 * boost;
      r2.rotation.y = -t * 0.8;
      r3.rotation.y = t * 1.7 * boost;
      r3.rotation.z = -t * 1.2;
      core.rotation.y = Math.sin(t * 1.2) * 0.3;
    };
  } else if (archetype === 'treewarden') {
    // YGGDRASIL TREE-WARDEN: Sculpted obsidian trunk + golden-emerald antler branches + glowing prism canopy
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 1.5, 6), armor);
    trunk.position.y = -0.35;
    const faceEyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.12), eyeMat);
    faceEyeL.position.set(-0.34, 0.08, 0.13);
    const faceEyeR = faceEyeL.clone();
    faceEyeR.position.z = -0.13;
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.05, 6, 6), gold);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = -1.0;

    const canopy = new THREE.Group();
    canopy.position.y = 0.52;
    const leaves: THREE.Mesh[] = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const dist = i === 0 ? 0 : 0.78;
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.75, 5), gold);
      branch.position.set(Math.cos(a) * dist * 0.5, 0.2, Math.sin(a) * dist * 0.5);
      branch.rotation.z = -Math.cos(a) * 0.6;
      branch.rotation.x = Math.sin(a) * 0.6;
      if (i > 0) canopy.add(branch);

      const leaf = new THREE.Mesh(new THREE.OctahedronGeometry(i === 0 ? 0.42 : 0.28, 0), coreMat);
      leaf.position.set(Math.cos(a) * dist, i === 0 ? 0.62 : 0.45 + (i % 2) * 0.2, Math.sin(a) * dist);
      canopy.add(leaf);
      leaves.push(leaf);
    }

    group.add(trunk, faceEyeL, faceEyeR, pedRing, canopy);
    updateFn = (t) => {
      group.position.y = Math.sin(t * 1.7) * 0.14;
      canopy.rotation.y = t * 0.45;
      leaves.forEach((lf, i) => {
        lf.rotation.y = t * 1.8 + i;
        lf.position.y += Math.sin(t * 2.6 + i) * 0.0025;
      });
    };
  } else if (archetype === 'weaver') {
    // STORM-LIMBED WEAVER: Armored faceted core + cyclops optic lens + 6 articulated glowing crystal legs
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 0), armor);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 6, 8), gold);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.45;
    const opticRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 20), gold);
    opticRing.rotation.y = Math.PI / 2;
    opticRing.position.set(-0.62, 0.05, 0);
    const optic = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), eyeMat);
    optic.position.set(-0.64, 0.05, 0);
    group.add(body, crown, opticRing, optic);

    const legs: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? 1 : -1;
      const idx = i % 3;
      const legRoot = new THREE.Group();
      legRoot.position.set(-0.15 + idx * 0.34, -0.05, side * 0.56);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.85, 5), armor);
      upper.position.set(0, 0.25, side * 0.32);
      upper.rotation.x = side * 0.9;
      const joint = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), coreMat);
      joint.position.set(0, 0.52, side * 0.66);
      const lower = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.05, 4), coreMat);
      lower.position.set(-0.08, -0.02, side * 0.86);
      lower.rotation.x = side * 2.8;
      legRoot.add(upper, joint, lower);
      group.add(legRoot);
      legs.push(legRoot);
    }

    updateFn = (t, opts = {}) => {
      const imp = opts.impact || 0;
      group.position.y = 0.1 + Math.sin(t * 2.4) * 0.14;
      crown.rotation.z = t * 1.2;
      legs.forEach((lg, i) => {
        const side = i < 3 ? 1 : -1;
        lg.rotation.x = Math.sin(t * (3.2 + imp * 5) + i * 1.1) * 0.24 * side;
      });
    };
  } else {
    // WINGED CROWNED FOG SOVEREIGN: Hooded arch-wraith, floating fractured crown, 6 sweeping seraph wings, orbiting time-shards
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.95, 7), armor);
    robe.position.y = -0.25;
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), coreMat);
    chestCore.position.set(-0.44, 0.12, 0);

    const head = new THREE.Group();
    head.position.set(0, 0.92, 0);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.72, 6), armor);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.12), eyeMat);
    eyeL.position.set(-0.3, -0.05, 0.12);
    const eyeR = eyeL.clone();
    eyeR.position.z = -0.12;
    head.add(hood, eyeL, eyeR);

    // Fractured floating golden crown shards
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 1.48, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 4), gold);
      spike.position.set(Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44);
      spike.rotation.z = -Math.cos(a) * 0.25;
      crownGroup.add(spike);
    }

    // 6 Sweeping Crystal Seraph Wings
    const wings: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const tier = Math.floor(i / 2);
      const wing = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 1.65 - tier * 0.25, 4),
        tier === 1 ? gold : coreMat
      );
      wing.position.set(0.28, 0.55 - tier * 0.36, side * (0.85 + tier * 0.18));
      wing.rotation.x = side * (1.05 + tier * 0.24);
      wing.rotation.z = -0.3;
      group.add(wing);
      wings.push(wing);
    }

    group.add(robe, chestCore, head, crownGroup);

    updateFn = (t, opts = {}) => {
      const imp = opts.impact || 0;
      group.position.y = Math.sin(t * 1.9) * 0.18;
      crownGroup.rotation.y = t * 1.1;
      crownGroup.position.y = 1.48 + Math.sin(t * 2.8) * 0.08;
      chestCore.rotation.y = t * 2.5;
      wings.forEach((w, idx) => {
        const side = idx % 2 === 0 ? 1 : -1;
        w.rotation.y = Math.sin(t * (2.6 + imp * 6) + idx * 0.5) * 0.28 * side;
      });
    };
  }

  return {
    group,
    update: updateFn,
    setCrimsonFlash: (intensity: number) => {
      flashMaterials.forEach((m) => {
        m.emissive.setHex(intensity > 0.15 ? 0xf43f5e : accentHex);
        m.emissiveIntensity = 1.9 + intensity * 2.0;
      });
    },
  };
}

// ================= 4. CITADEL MINIATURE ARCHITECTURAL MONUMENTS =================

export function buildCitadelMonument(
  world: WorldDefinition,
  colorHex: number,
  unlocked: boolean
): THREE.Group {
  const g = new THREE.Group();
  const armor = obsidianArmorMat(unlocked ? 0x162238 : 0x0f1522);
  const gold = arcaneGoldMat(unlocked ? 0xf5c451 : 0x475569);
  const core = neonCoreMat(colorHex, unlocked ? 1.65 : 0.25);

  const arch = getBossArchetype(world);
  if (world.isFogGauntlet) {
    // Crowned Crimson Spire Citadel
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.35, 6), armor);
    spire.position.y = 0.1;
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), core);
    jewel.position.y = 0.95;
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 6), gold);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.45;
    g.add(spire, jewel, crown);
  } else if (arch === 'treewarden') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.72, 6), armor);
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), core);
    canopy.position.y = 0.56;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 6, 6), gold);
    collar.rotation.x = Math.PI / 2;
    g.add(trunk, canopy, collar);
  } else if (arch === 'astrolabe') {
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 6, 24), gold);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 20), armor);
    r2.rotation.x = Math.PI / 2;
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), core);
    g.add(r1, r2, diamond);
  } else {
    // Faceted Arcane Obelisk Monument
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.28, 6), armor);
    base.position.y = -0.35;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 6, 6), gold);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = -0.2;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), core);
    crystal.scale.set(0.85, 1.38, 0.85);
    crystal.position.y = 0.34;
    g.add(base, trim, crystal);
  }

  return g;
}

// ================= 5. BLITZ 3D HOSTILE INTERCEPTOR DRONE =================

export function buildBlitzDrone(colorHex: number): {
  group: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const armor = obsidianArmorMat(0x141d31);
  const coreMat = neonCoreMat(colorHex, 2.0);
  const gold = arcaneGoldMat();

  const hull = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), armor);
  hull.scale.set(1.1, 0.8, 1.45);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), coreMat);
  eye.position.set(0, 0.04, 0.62);
  const wingGeo = new THREE.ConeGeometry(0.18, 1.1, 4);
  const wingL = new THREE.Mesh(wingGeo, coreMat);
  wingL.position.set(-0.78, 0, -0.1);
  wingL.rotation.z = Math.PI / 2.2;
  const wingR = wingL.clone();
  wingR.position.x = 0.78;
  wingR.rotation.z = -Math.PI / 2.2;
  const finTop = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 3), gold);
  finTop.position.set(0, 0.52, -0.15);
  group.add(hull, eye, wingL, wingR, finTop);

  return { group, coreMat };
}

// ================= 6. VISUAL LAB BEVELED CRYSTAL PILLAR & POINTER BEACON =================

export function buildCrystalPillar(
  height: number,
  colorHex: number
): { group: THREE.Group; crystalMat: THREE.MeshStandardMaterial; cap: THREE.Mesh } {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.22, 6), obsidianArmorMat(0x131d33));
  base.position.y = 0.11;
  const goldCollar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 6, 6), arcaneGoldMat());
  goldCollar.rotation.x = Math.PI / 2;
  goldCollar.position.y = 0.24;

  const crystalMat = neonCoreMat(colorHex, 1.1);
  const bodyH = Math.max(0.35, height);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.34, bodyH, 6), crystalMat);
  shaft.position.y = 0.24 + bodyH / 2;

  const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), neonCoreMat(0xffffff, 1.6));
  cap.position.y = 0.24 + bodyH + 0.34;
  group.add(base, goldCollar, shaft, cap);

  return { group, crystalMat, cap };
}

export function buildPointerBeacon(colorHex = 0xf59e0b): THREE.Group {
  const g = new THREE.Group();
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 4), neonCoreMat(colorHex, 2.2));
  arrow.rotation.x = Math.PI;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 20), arcaneGoldMat());
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.18;
  g.add(arrow, halo);
  return g;
}

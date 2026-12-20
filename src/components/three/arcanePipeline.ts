import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface ArcaneRenderPipeline {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  render: () => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

/**
 * Shared Arcane Circuitry 3D Render Pipeline:
 * - ACESFilmicToneMapping for crisp neon highlights without washout
 * - Procedural RoomEnvironment PMREM for realistic brushed obsidian & arcane gold reflections
 * - Selective UnrealBloomPass in 'ultra' mode, zero-overhead direct render in 'lite' mode
 */
export function createArcanePipeline(
  container: HTMLElement,
  opts: {
    fov?: number;
    fxQuality?: 'ultra' | 'lite';
    bloomStrength?: number;
    bloomRadius?: number;
    bloomThreshold?: number;
    fogDensity?: number;
  } = {}
): ArcaneRenderPipeline | null {
  const {
    fov = 42,
    fxQuality = 'ultra',
    bloomStrength = 0.32,
    bloomRadius = 0.35,
    bloomThreshold = 0.78,
    fogDensity = 0.018,
  } = opts;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  const width = container.clientWidth || 860;
  const height = container.clientHeight || 240;
  const isCompactViewport = typeof window !== 'undefined' && window.innerWidth < 640;
  const dpr = Math.min(
    window.devicePixelRatio || 1,
    fxQuality === 'ultra' && !isCompactViewport ? 2 : 1.5
  );
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height);
  renderer.setClearColor(0x060a14, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060a14);
  if (fogDensity > 0) {
    scene.fog = new THREE.FogExp2(0x060a14, fogDensity);
  }

  // Procedural studio environment map for obsidian & metallic gold sheen
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = fxQuality === 'ultra' ? 0.95 : 0.65;

  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 160);

  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;

  if (fxQuality === 'ultra') {
    composer = new EffectComposer(renderer);
    composer.setSize(width, height);
    composer.setPixelRatio(dpr);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(64, Math.floor(width / 2)), Math.max(64, Math.floor(height / 2))),
      bloomStrength,
      bloomRadius,
      bloomThreshold
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  return {
    renderer,
    scene,
    camera,
    render: () => {
      if (composer) composer.render();
      else renderer.render(scene, camera);
    },
    resize: (w: number, h: number) => {
      const safeW = Math.max(100, w);
      const safeH = Math.max(100, h);
      camera.aspect = safeW / safeH;
      camera.updateProjectionMatrix();
      renderer.setSize(safeW, safeH);
      if (composer) composer.setSize(safeW, safeH);
      if (bloomPass) {
        bloomPass.setSize(Math.max(64, Math.floor(safeW / 2)), Math.max(64, Math.floor(safeH / 2)));
      }
    },
    dispose: () => {
      envTex.dispose();
      pmrem.dispose();
      composer?.dispose();
      renderer.dispose();
    },
  };
}

// ================= SHARED PBR & SHADER MATERIAL FACTORIES =================

export function obsidianArmorMat(tintHex = 0x253554): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: tintHex,
    metalness: 0.74,
    roughness: 0.28,
    flatShading: true,
  });
}

export function arcaneGoldMat(colorHex = 0xf5c451): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: 0x4a2f03,
    emissiveIntensity: 0.22,
    metalness: 0.88,
    roughness: 0.2,
    flatShading: true,
  });
}

export function neonCoreMat(colorHex: number, intensity = 1.15): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: intensity,
    metalness: 0.2,
    roughness: 0.15,
    toneMapped: true,
  });
}

/**
 * Custom GLSL Fresnel + Animated Scanline Hex Energy Dome Shader!
 * Crystal-clear center so the sculpted Boss stays crisp inside, with luminous rim + hex scan bands.
 */
export function createFresnelShieldMaterial(colorHex: number, opacity = 0.36): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: { value: 0 },
      uImpact: { value: 0 },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uImpact;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(N, V)), 3.6);
        float scan = 0.5 + 0.5 * sin(vLocalPos.y * 16.0 - uTime * 4.2);
        float hexBand = smoothstep(0.84, 0.99, scan) * 0.22;
        vec3 col = uColor * (1.05 + fresnel * 0.65) + vec3(uImpact * 0.45);
        float alpha = clamp((fresnel * 0.92 + 0.015 + hexBand + uImpact * 0.35) * uOpacity, 0.0, 0.65);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

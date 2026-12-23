import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import type { LightingMode } from './types';

function createSkyTexture(mode: LightingMode): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (mode === 'day') {
    grad.addColorStop(0.0, '#4f86c6');
    grad.addColorStop(0.35, '#8cb9df');
    grad.addColorStop(0.55, '#e8e4d8');
    grad.addColorStop(0.6, '#c4b89d');
    grad.addColorStop(1.0, '#6c685a');
  } else {
    grad.addColorStop(0.0, '#070b18');
    grad.addColorStop(0.38, '#13203d');
    grad.addColorStop(0.54, '#243252');
    grad.addColorStop(0.62, '#181c28');
    grad.addColorStop(1.0, '#0b0d14');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  if (mode === 'day') {
    // Soft sun halo
    const sun = ctx.createRadialGradient(360, 72, 4, 360, 72, 70);
    sun.addColorStop(0, 'rgba(255,248,220,0.95)');
    sun.addColorStop(0.35, 'rgba(255,232,175,0.4)');
    sun.addColorStop(1, 'rgba(255,232,175,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(280, 0, 160, 150);
  } else {
    // Subtle moon glow
    const moon = ctx.createRadialGradient(140, 58, 2, 140, 58, 36);
    moon.addColorStop(0, 'rgba(220,234,255,0.85)');
    moon.addColorStop(1, 'rgba(180,205,255,0)');
    ctx.fillStyle = moon;
    ctx.fillRect(90, 16, 100, 90);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface LightingRig {
  setMode: (mode: LightingMode) => void;
  dispose: () => void;
}

export function setupLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  mats: MaterialLibrary,
  streetLightPositions: THREE.Vector3[]
): LightingRig {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const daySky = createSkyTexture('day');
  const nightSky = createSkyTexture('night');
  const dayEnv = pmrem.fromEquirectangular(daySky).texture;
  const nightEnv = pmrem.fromEquirectangular(nightSky).texture;

  // Primary Sun / Moon directional light
  const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
  sunLight.position.set(48, 62, 42);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 185;
  const d = 58;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);

  // Soft sky-ground hemisphere bounce
  const hemiLight = new THREE.HemisphereLight(0xb8d7f5, 0x8f7a56, 0.92);
  scene.add(hemiLight);

  // Opposite subtle cool fill light so shadowed facades remain legible
  const fillLight = new THREE.DirectionalLight(0xc2d9f2, 0.52);
  fillLight.position.set(-42, 26, -34);
  scene.add(fillLight);

  // Night practical warm point lights (streetlamps + gate + courtyard)
  const nightLights: THREE.PointLight[] = [];
  for (const pos of streetLightPositions) {
    const p = new THREE.PointLight(0xffcb80, 0, 26, 1.5);
    p.position.copy(pos);
    scene.add(p);
    nightLights.push(p);
  }
  const gateSpot = new THREE.PointLight(0xffdfb0, 0, 22, 1.4);
  gateSpot.position.set(0, 6.2, 34.5);
  scene.add(gateSpot);
  nightLights.push(gateSpot);

  const courtyardLight = new THREE.PointLight(0xffd28a, 0, 42, 1.2);
  courtyardLight.position.set(0, 8.5, -12.5);
  scene.add(courtyardLight);
  nightLights.push(courtyardLight);

  const setMode = (mode: LightingMode) => {
    if (mode === 'day') {
      scene.background = new THREE.Color(0xcde0f0);
      scene.environment = dayEnv;
      scene.fog = new THREE.Fog(0xd8e4ee, 105, 245);
      sunLight.color.setHex(0xfff1d6);
      sunLight.intensity = 2.35;
      sunLight.position.set(48, 62, 42);
      hemiLight.color.setHex(0xb8d7f5);
      hemiLight.groundColor.setHex(0x8f7a56);
      hemiLight.intensity = 0.92;
      fillLight.intensity = 0.52;
      renderer.toneMappingExposure = 1.04;

      mats.lampGlow.emissiveIntensity = 0.08;
      mats.windowGlassNightLit.emissiveIntensity = 0.0;
      mats.gateSign.emissiveIntensity = 0.0;
      nightLights.forEach((l) => (l.intensity = 0));
    } else {
      scene.background = new THREE.Color(0x0b1224);
      scene.environment = nightEnv;
      scene.fog = new THREE.Fog(0x0d152a, 85, 210);
      sunLight.color.setHex(0x9cb8ea);
      sunLight.intensity = 0.72;
      sunLight.position.set(-40, 56, 36);
      hemiLight.color.setHex(0x2e4575);
      hemiLight.groundColor.setHex(0x1f1912);
      hemiLight.intensity = 0.52;
      fillLight.intensity = 0.25;
      renderer.toneMappingExposure = 1.12;

      mats.lampGlow.emissiveIntensity = 1.85;
      mats.windowGlassNightLit.emissiveIntensity = 0.85;
      mats.gateSign.emissiveIntensity = 0.52;
      nightLights.forEach((l, i) => {
        l.intensity = i >= streetLightPositions.length ? 36 : 26;
      });
    }
  };

  // Initialize day mode
  setMode('day');

  return {
    setMode,
    dispose: () => {
      daySky.dispose();
      nightSky.dispose();
      dayEnv.dispose();
      nightEnv.dispose();
      pmrem.dispose();
    },
  };
}

import * as THREE from 'three';
import type { TextureBundle } from './textures';

export interface MaterialLibrary {
  stuccoYellow: THREE.MeshStandardMaterial;
  stuccoTrimWhite: THREE.MeshStandardMaterial;
  stuccoVilla: THREE.MeshStandardMaterial;
  stuccoWallBase: THREE.MeshStandardMaterial;
  roofTerracotta: THREE.MeshStandardMaterial;
  roofSlateDark: THREE.MeshStandardMaterial;
  brickExposed: THREE.MeshStandardMaterial;
  woodShutter: THREE.MeshStandardMaterial;
  woodShutterGreen: THREE.MeshStandardMaterial;
  woodDarkFrame: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshPhysicalMaterial;
  windowGlassNightLit: THREE.MeshStandardMaterial;
  ironDark: THREE.MeshStandardMaterial;
  metalGreenLamp: THREE.MeshStandardMaterial;
  metalSilver: THREE.MeshStandardMaterial;
  metalBlueHoop: THREE.MeshStandardMaterial;
  metalOrangeRim: THREE.MeshStandardMaterial;
  stoneStep: THREE.MeshStandardMaterial;
  concreteBase: THREE.MeshStandardMaterial;
  courtyardPaving: THREE.MeshStandardMaterial;
  sidewalkPaving: THREE.MeshStandardMaterial;
  asphaltRoad: THREE.MeshStandardMaterial;
  terrazzoFloor: THREE.MeshStandardMaterial;
  basketballCourt: THREE.MeshStandardMaterial;
  gateSign: THREE.MeshStandardMaterial;
  addressPlaque: THREE.MeshStandardMaterial;
  portrait: THREE.MeshStandardMaterial;
  murals: THREE.MeshStandardMaterial[];
  barkWhitewashed: THREE.MeshStandardMaterial;
  barkUpper: THREE.MeshStandardMaterial;
  leafCard: THREE.MeshStandardMaterial;
  shrubGreen: THREE.MeshStandardMaterial;
  bulletinBoard: THREE.MeshStandardMaterial;
  redBanner: THREE.MeshStandardMaterial;
  vnFlag: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  awningGreen: THREE.MeshStandardMaterial;
  contextBuildingA: THREE.MeshStandardMaterial;
  contextBuildingB: THREE.MeshStandardMaterial;
  contextRoof: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(textures: TextureBundle): MaterialLibrary {
  const all: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    all.push(m);
    return m;
  };

  const stuccoYellow = reg(
    new THREE.MeshStandardMaterial({
      map: textures.stuccoColor,
      bumpMap: textures.stuccoBump,
      bumpScale: 0.035,
      roughness: 0.86,
      metalness: 0.02,
    })
  );

  const stuccoTrimWhite = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf4efe2,
      bumpMap: textures.stuccoBump,
      bumpScale: 0.015,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  const stuccoVilla = reg(
    new THREE.MeshStandardMaterial({
      map: textures.villaStuccoColor,
      bumpMap: textures.stuccoBump,
      bumpScale: 0.025,
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  const stuccoWallBase = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc9a14b,
      bumpMap: textures.stuccoBump,
      bumpScale: 0.03,
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  const roofTerracotta = reg(
    new THREE.MeshStandardMaterial({
      map: textures.roofTileColor,
      bumpMap: textures.roofTileBump,
      bumpScale: 0.08,
      roughness: 0.78,
      metalness: 0.04,
    })
  );

  const roofSlateDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x45413e,
      bumpMap: textures.roofTileBump,
      bumpScale: 0.06,
      roughness: 0.72,
      metalness: 0.12,
    })
  );

  const brickExposed = reg(
    new THREE.MeshStandardMaterial({
      map: textures.brickColor,
      bumpMap: textures.brickBump,
      bumpScale: 0.05,
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  const woodShutter = reg(
    new THREE.MeshStandardMaterial({
      map: textures.woodShutterColor,
      bumpMap: textures.woodShutterBump,
      bumpScale: 0.06,
      roughness: 0.74,
      metalness: 0.05,
    })
  );

  const woodShutterGreen = reg(
    new THREE.MeshStandardMaterial({
      color: 0x3b584d,
      bumpMap: textures.woodShutterBump,
      bumpScale: 0.05,
      roughness: 0.72,
      metalness: 0.05,
    })
  );

  const woodDarkFrame = reg(
    new THREE.MeshStandardMaterial({
      color: 0x2f251d,
      roughness: 0.7,
      metalness: 0.06,
    })
  );

  const windowGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x283a47,
      roughness: 0.08,
      metalness: 0.15,
      reflectivity: 0.9,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.4,
    })
  );

  const windowGlassNightLit = reg(
    new THREE.MeshStandardMaterial({
      color: 0x33424d,
      emissive: new THREE.Color(0xffc978),
      emissiveIntensity: 0.0,
      roughness: 0.25,
      metalness: 0.1,
    })
  );

  const ironDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1d2522,
      roughness: 0.42,
      metalness: 0.72,
    })
  );

  const metalGreenLamp = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1f533a,
      roughness: 0.38,
      metalness: 0.58,
    })
  );

  const metalSilver = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd4d9de,
      roughness: 0.26,
      metalness: 0.88,
    })
  );

  const metalBlueHoop = reg(
    new THREE.MeshStandardMaterial({
      color: 0x2b4a69,
      roughness: 0.4,
      metalness: 0.6,
    })
  );

  const metalOrangeRim = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd1522a,
      roughness: 0.45,
      metalness: 0.4,
    })
  );

  const stoneStep = reg(
    new THREE.MeshStandardMaterial({
      color: 0x8d4a3a,
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  const concreteBase = reg(
    new THREE.MeshStandardMaterial({
      color: 0x9f9a8f,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const courtyardPaving = reg(
    new THREE.MeshStandardMaterial({
      map: textures.courtyardColor,
      bumpMap: textures.courtyardBump,
      bumpScale: 0.04,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const sidewalkPaving = reg(
    new THREE.MeshStandardMaterial({
      map: textures.sidewalkColor,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.04,
      roughness: 0.9,
      metalness: 0.01,
    })
  );

  const asphaltRoad = reg(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltColor,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.03,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const terrazzoFloor = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd8cebc,
      roughness: 0.34,
      metalness: 0.05,
    })
  );

  const basketballCourt = reg(
    new THREE.MeshStandardMaterial({
      map: textures.basketballCourt,
      roughness: 0.78,
      metalness: 0.03,
    })
  );

  const gateSign = reg(
    new THREE.MeshStandardMaterial({
      map: textures.gateSign,
      roughness: 0.38,
      metalness: 0.14,
      emissive: new THREE.Color(0x1f4d91),
      emissiveIntensity: 0.0,
    })
  );

  const addressPlaque = reg(
    new THREE.MeshStandardMaterial({
      map: textures.addressPlaque,
      roughness: 0.35,
      metalness: 0.2,
    })
  );

  const portrait = reg(
    new THREE.MeshStandardMaterial({
      map: textures.portraitTexture,
      roughness: 0.52,
      metalness: 0.04,
    })
  );

  const murals = textures.murals.map((tex) =>
    reg(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.72,
        metalness: 0.04,
      })
    )
  );

  const barkWhitewashed = reg(
    new THREE.MeshStandardMaterial({
      map: textures.barkWhitewashedColor,
      bumpMap: textures.barkBump,
      bumpScale: 0.09,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const barkUpper = reg(
    new THREE.MeshStandardMaterial({
      color: 0x4c3d31,
      bumpMap: textures.barkBump,
      bumpScale: 0.09,
      roughness: 0.94,
      metalness: 0.0,
    })
  );

  const leafCard = reg(
    new THREE.MeshStandardMaterial({
      map: textures.leafCluster,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.82,
      metalness: 0.0,
    })
  );

  const shrubGreen = reg(
    new THREE.MeshStandardMaterial({
      color: 0x3b6935,
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  const bulletinBoard = reg(
    new THREE.MeshStandardMaterial({
      map: textures.bulletinBoard,
      roughness: 0.55,
      metalness: 0.06,
    })
  );

  const redBanner = reg(
    new THREE.MeshStandardMaterial({
      map: textures.redBanner,
      roughness: 0.78,
      side: THREE.DoubleSide,
    })
  );

  const vnFlag = reg(
    new THREE.MeshStandardMaterial({
      map: textures.vnFlag,
      roughness: 0.75,
      side: THREE.DoubleSide,
    })
  );

  const lampGlow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf7f2e3,
      emissive: new THREE.Color(0xffd796),
      emissiveIntensity: 0.08,
      roughness: 0.25,
      metalness: 0.0,
    })
  );

  const awningGreen = reg(
    new THREE.MeshStandardMaterial({
      color: 0x2a6c5a,
      roughness: 0.58,
      metalness: 0.22,
    })
  );

  const contextBuildingA = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc8c0b2,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const contextBuildingB = reg(
    new THREE.MeshStandardMaterial({
      color: 0xb6b2a6,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const contextRoof = reg(
    new THREE.MeshStandardMaterial({
      color: 0x7b564a,
      roughness: 0.88,
      metalness: 0.04,
    })
  );

  return {
    stuccoYellow,
    stuccoTrimWhite,
    stuccoVilla,
    stuccoWallBase,
    roofTerracotta,
    roofSlateDark,
    brickExposed,
    woodShutter,
    woodShutterGreen,
    woodDarkFrame,
    windowGlass,
    windowGlassNightLit,
    ironDark,
    metalGreenLamp,
    metalSilver,
    metalBlueHoop,
    metalOrangeRim,
    stoneStep,
    concreteBase,
    courtyardPaving,
    sidewalkPaving,
    asphaltRoad,
    terrazzoFloor,
    basketballCourt,
    gateSign,
    addressPlaque,
    portrait,
    murals,
    barkWhitewashed,
    barkUpper,
    leafCard,
    shrubGreen,
    bulletinBoard,
    redBanner,
    vnFlag,
    lampGlow,
    awningGreen,
    contextBuildingA,
    contextBuildingB,
    contextRoof,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}

import * as THREE from 'three';
import type { MaterialLibrary } from '../materials';
import { createAncientTree } from './trees';

function tagLandmark(obj: THREE.Object3D, landmarkId: string) {
  obj.traverse((child) => {
    child.userData.landmarkId = landmarkId;
  });
}

/**
 * Vintage Hanoi triple-globe green streetlamp seen in Photos 2 & 12.
 */
function createTripleGlobeLamp(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.12, 4.4, 8),
    mats.metalGreenLamp
  );
  pole.position.y = 2.2;
  pole.castShadow = true;
  g.add(pole);

  // Decorative base flare
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.65, 8),
    mats.metalGreenLamp
  );
  base.position.y = 0.325;
  g.add(base);

  const globeOffsets = [
    { x: 0, y: 4.58, z: 0 },
    { x: -0.44, y: 4.18, z: 0 },
    { x: 0.44, y: 4.18, z: 0 },
  ];

  for (const off of globeOffsets) {
    if (off.x !== 0) {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.06, 0.06),
        mats.metalGreenLamp
      );
      arm.position.set(off.x / 2, 4.08, 0);
      g.add(arm);
    }
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 12, 10),
      mats.lampGlow
    );
    globe.position.set(off.x, off.y, off.z);
    g.add(globe);
  }
  return g;
}

/**
 * Builds Phố Phan Đình Phùng boulevard, wide sidewalks carpeted with golden leaves,
 * iconic arched canopy rows of ancient sấu trees with whitewashed trunks,
 * vintage green streetlamps, and grounded Ba Đình surrounding context buildings.
 */
export function createEnvironment(mats: MaterialLibrary): {
  streetGroup: THREE.Group;
  streetTreesGroup: THREE.Group;
  contextGroup: THREE.Group;
  canopies: THREE.Group[];
  streetLightPositions: THREE.Vector3[];
} {
  const streetGroup = new THREE.Group();
  streetGroup.name = 'pdp-street';
  const streetTreesGroup = new THREE.Group();
  const contextGroup = new THREE.Group();
  const canopies: THREE.Group[] = [];
  const streetLightPositions: THREE.Vector3[] = [];

  // Far ground apron so camera never sees void under the campus
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 320),
    new THREE.MeshStandardMaterial({ color: 0x6f7368, roughness: 0.96, metalness: 0.0 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.08;
  apron.receiveShadow = true;
  contextGroup.add(apron);

  // North Sidewalk (between wall Z=+32 and street curb Z=+40)
  const northSidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(180, 0.14, 8.2),
    mats.sidewalkPaving
  );
  northSidewalk.position.set(0, 0.02, 36.1);
  northSidewalk.receiveShadow = true;
  streetGroup.add(northSidewalk);

  // Asphalt Roadway (Phố Phan Đình Phùng: Z = +40.2 to +52.2)
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 12.2),
    mats.asphaltRoad
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.02, 46.2);
  road.receiveShadow = true;
  streetGroup.add(road);

  // Dashed white lane divider (Photo 1!)
  const dashGeo = new THREE.PlaneGeometry(3.2, 0.18);
  const dashMat = new THREE.MeshStandardMaterial({ color: 0xe6e6e0, roughness: 0.85 });
  for (let x = -80; x <= 80; x += 6.8) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, -0.01, 46.2);
    streetGroup.add(dash);
  }

  // South Sidewalk (Z = +52.2 to +59.5)
  const southSidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(180, 0.14, 7.2),
    mats.sidewalkPaving
  );
  southSidewalk.position.set(0, 0.02, 55.9);
  southSidewalk.receiveShadow = true;
  streetGroup.add(southSidewalk);

  // Vintage triple-globe Hanoi streetlamps along North sidewalk
  for (const lx of [-32, -16, 16, 32]) {
    const lamp = createTripleGlobeLamp(mats);
    lamp.position.set(lx, 0.08, 37.8);
    streetGroup.add(lamp);
    streetLightPositions.push(new THREE.Vector3(lx, 4.4, 37.8));
  }

  // Twin rows of towering ancient sấu trees arching over Phố Phan Đình Phùng!
  // Leave a clear sightline corridor directly in front of Gate 30 (X = -10 to +10)
  const northTreeXs = [-46, -34, -22, -12, 12, 22, 34, 46];
  const southTreeXs = [-44, -30, -18, -11, 11, 20, 32, 46];

  northTreeXs.forEach((tx, idx) => {
    const built = createAncientTree(mats, {
      height: 14.2 + (idx % 2) * 1.1,
      trunkRadius: 0.48,
      canopySpread: 6.8,
      leanZ: 1.5, // Arch gently over the road
      seed: 300 + idx * 17,
      whitewashed: true,
    });
    built.group.position.set(tx, 0.08, 39.2);
    streetTreesGroup.add(built.group);
    canopies.push(built.canopy);
  });

  southTreeXs.forEach((tx, idx) => {
    const built = createAncientTree(mats, {
      height: 14.0 + (idx % 3) * 0.9,
      trunkRadius: 0.48,
      canopySpread: 6.8,
      leanZ: -1.6, // Arch back over the road to create the tunnel!
      seed: 500 + idx * 19,
      whitewashed: true,
    });
    built.group.position.set(tx, 0.08, 53.0);
    streetTreesGroup.add(built.group);
    canopies.push(built.canopy);
  });

  tagLandmark(streetGroup, 'pdp-street');

  // Subtle Ba Đình low-rise urban neighborhood silhouettes surrounding campus
  const blockDefs = [
    // Across Phan Đình Phùng street (south side, kept low so aerial view stays clear)
    { x: -38, z: 68, w: 18, d: 14, h: 10 },
    { x: -16, z: 69, w: 16, d: 14, h: 12 },
    { x: 18, z: 69, w: 20, d: 14, h: 11 },
    { x: 42, z: 68, w: 18, d: 14, h: 9.5 },
    // West neighbors
    { x: -49, z: 12, w: 16, d: 22, h: 11.5 },
    { x: -50, z: -14, w: 16, d: 22, h: 10 },
    // East neighbors
    { x: 49, z: 10, w: 16, d: 22, h: 12 },
    { x: 50, z: -16, w: 16, d: 22, h: 10.5 },
    // North (toward Cửa Bắc / Quán Thánh)
    { x: -24, z: -48, w: 22, d: 12, h: 11 },
    { x: 0, z: -50, w: 24, d: 14, h: 13 },
    { x: 26, z: -48, w: 20, d: 12, h: 10 },
  ];

  blockDefs.forEach((b, i) => {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      i % 2 === 0 ? mats.contextBuildingA : mats.contextBuildingB
    );
    body.position.set(b.x, b.h / 2, b.z);
    body.castShadow = false;
    body.receiveShadow = true;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(b.w + 0.4, 0.5, b.d + 0.4),
      mats.contextRoof
    );
    roof.position.set(b.x, b.h + 0.25, b.z);
    contextGroup.add(body, roof);
  });

  return { streetGroup, streetTreesGroup, contextGroup, canopies, streetLightPositions };
}

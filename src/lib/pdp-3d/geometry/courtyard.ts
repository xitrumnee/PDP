import * as THREE from 'three';
import type { MaterialLibrary } from '../materials';
import { createAncientTree } from './trees';

function tagLandmark(obj: THREE.Object3D, landmarkId: string) {
  obj.traverse((child) => {
    child.userData.landmarkId = landmarkId;
  });
}

function createBasketballHoop(mats: MaterialLibrary, facing: 1 | -1): THREE.Group {
  const g = new THREE.Group();

  // Curved steel stanchion pole (matches Photo 6!)
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.1, 3.4, 10),
    mats.metalBlueHoop
  );
  pole.position.set(0, 1.7, -facing * 0.75);
  pole.castShadow = true;
  g.add(pole);

  // Horizontal extension arm
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.14, 0.85),
    mats.metalBlueHoop
  );
  arm.position.set(0, 3.12, -facing * 0.36);
  arm.castShadow = true;
  g.add(arm);

  // White rectangular backboard with black target square
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.82, 1.12, 0.06),
    mats.stuccoTrimWhite
  );
  board.position.set(0, 3.32, 0.08 * facing);
  board.castShadow = true;
  g.add(board);

  const outerBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(1.74, 1.04),
    mats.ironDark
  );
  outerBorder.position.set(0, 3.32, facing * 0.115);
  if (facing === -1) outerBorder.rotation.y = Math.PI;
  // Inner white face leaving dark border
  const innerFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 0.92),
    mats.stuccoTrimWhite
  );
  innerFace.position.set(0, 3.32, facing * 0.118);
  if (facing === -1) innerFace.rotation.y = Math.PI;

  const targetSq = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.44),
    mats.ironDark
  );
  targetSq.position.set(0, 3.16, facing * 0.121);
  if (facing === -1) targetSq.rotation.y = Math.PI;
  const targetInner = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.34),
    mats.stuccoTrimWhite
  );
  targetInner.position.set(0, 3.16, facing * 0.124);
  if (facing === -1) targetInner.rotation.y = Math.PI;

  g.add(outerBorder, innerFace, targetSq, targetInner);

  // Orange hoop rim
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.024, 8, 18),
    mats.metalOrangeRim
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 2.98, facing * 0.36);
  g.add(rim);

  return g;
}

function createBench(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  // Classic Hanoi concrete-legged wooden/stone school bench (Photo 3 & 7)
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.08, 0.46),
    mats.concreteBase
  );
  seat.position.y = 0.46;
  seat.castShadow = true;
  seat.receiveShadow = true;

  const back = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.36, 0.07),
    mats.concreteBase
  );
  back.position.set(0, 0.72, -0.2);
  back.rotation.x = -0.18;
  back.castShadow = true;

  const legL = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.46, 0.42),
    mats.stuccoTrimWhite
  );
  legL.position.set(-0.7, 0.23, 0);
  const legR = legL.clone();
  legR.position.x = 0.7;

  g.add(seat, back, legL, legR);
  return g;
}

function createFlowerBed(mats: MaterialLibrary, w: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.28, d),
    mats.concreteBase
  );
  curb.position.y = 0.14;
  curb.receiveShadow = true;
  curb.castShadow = true;
  g.add(curb);

  const bushCount = Math.max(2, Math.round(w / 1.2));
  for (let i = 0; i < bushCount; i++) {
    const bx = -w / 2 + (w / bushCount) * (i + 0.5);
    const shrub = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.45 + (i % 2) * 0.08, 1),
      mats.shrubGreen
    );
    shrub.scale.set(1.2, 0.72, Math.min(1.1, d * 0.65));
    shrub.position.set(bx, 0.46, 0);
    shrub.castShadow = true;
    g.add(shrub);
  }
  return g;
}

/**
 * Builds the entire central courtyard: stone paving, basketball court + hoops,
 * Phan Đình Phùng statue pedestal, waving Vietnamese flagpole, ancient whitewashed trees,
 * benches, and flower beds.
 */
export function createCourtyard(mats: MaterialLibrary): {
  courtyardGroup: THREE.Group;
  monumentGroup: THREE.Group;
  treesGroup: THREE.Group;
  detailsGroup: THREE.Group;
  flagMesh: THREE.Mesh;
  canopies: THREE.Group[];
} {
  const courtyardGroup = new THREE.Group();
  courtyardGroup.name = 'courtyard-basketball';
  const monumentGroup = new THREE.Group();
  monumentGroup.name = 'statue-flagpole';
  const treesGroup = new THREE.Group();
  const detailsGroup = new THREE.Group();
  const canopies: THREE.Group[] = [];

  // Campus ground interlocking brick paving (covers entire walled block)
  const paving = new THREE.Mesh(
    new THREE.PlaneGeometry(71.4, 68.5),
    mats.courtyardPaving
  );
  paving.rotation.x = -Math.PI / 2;
  paving.position.set(0, 0.01, -2);
  paving.receiveShadow = true;
  courtyardGroup.add(paving);

  // Basketball Court (Photo 6 — green interior with terracotta red border!)
  const courtW = 19.0;
  const courtD = 12.2;
  const court = new THREE.Mesh(
    new THREE.PlaneGeometry(courtW, courtD),
    mats.basketballCourt
  );
  court.rotation.x = -Math.PI / 2;
  court.position.set(0, 0.03, 7.5);
  court.receiveShadow = true;
  courtyardGroup.add(court);

  // Two opposing hoops along the east-west axis of the court
  const hoopWest = createBasketballHoop(mats, 1);
  hoopWest.rotation.y = Math.PI / 2;
  hoopWest.position.set(-courtW / 2 + 1.1, 0, 7.5);
  const hoopEast = createBasketballHoop(mats, 1);
  hoopEast.rotation.y = -Math.PI / 2;
  hoopEast.position.set(courtW / 2 - 1.1, 0, 7.5);
  courtyardGroup.add(hoopWest, hoopEast);

  tagLandmark(courtyardGroup, 'courtyard-basketball');

  // --- Monument: Phan Đình Phùng Statue Pedestal (Photo 4 & official descriptions) ---
  const statueGroup = new THREE.Group();
  statueGroup.position.set(0, 0, -10.8);
  const pedBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.32, 2.4),
    mats.stoneStep
  );
  pedBase.position.y = 0.16;
  const pedBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.55, 1.15),
    mats.concreteBase
  );
  pedBody.position.y = 1.08;
  pedBody.castShadow = true;
  const bustMat = new THREE.MeshStandardMaterial({
    color: 0x5c5346,
    roughness: 0.45,
    metalness: 0.55,
  });
  const shoulders = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.44, 0.65, 10),
    bustMat
  );
  shoulders.position.y = 2.18;
  shoulders.castShadow = true;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    bustMat
  );
  head.position.y = 2.66;
  head.castShadow = true;
  const statueShrub = createFlowerBed(mats, 3.6, 1.1);
  statueShrub.position.z = -0.2;
  statueGroup.add(pedBase, pedBody, shoulders, head, statueShrub);
  monumentGroup.add(statueGroup);

  // --- Flagpole (Cột cờ Tổ quốc) ---
  const flagGroup = new THREE.Group();
  flagGroup.position.set(-7.6, 0, -9.8);
  const fBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.85, 0.6, 8),
    mats.stoneStep
  );
  fBase.position.y = 0.3;
  fBase.castShadow = true;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.11, 10.6, 10),
    mats.metalSilver
  );
  pole.position.y = 5.6;
  pole.castShadow = true;
  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    mats.metalSilver
  );
  finial.position.y = 10.95;

  const flagGeo = new THREE.PlaneGeometry(2.1, 1.4, 14, 6);
  // Shift flag so left edge attaches cleanly to the pole
  flagGeo.translate(1.05, 0, 0);
  const flagMesh = new THREE.Mesh(flagGeo, mats.vnFlag);
  flagMesh.position.set(0.05, 10.05, 0);
  flagMesh.castShadow = true;
  flagGroup.add(fBase, pole, finial, flagMesh);
  monumentGroup.add(flagGroup);

  tagLandmark(monumentGroup, 'statue-flagpole');

  // --- Courtyard Ancient Trees (whitewashed lower trunks matching Photos 3, 4, 6, 7!) ---
  const treeSpecs = [
    { x: -13.5, z: -4.2, h: 12.8, r: 0.46, spread: 5.8, seed: 12 },
    { x: 11.2, z: -3.4, h: 13.5, r: 0.52, spread: 6.4, seed: 24 },
    { x: 16.2, z: -6.8, h: 11.6, r: 0.4, spread: 5.0, seed: 33 },
    { x: -15.8, z: 3.8, h: 12.2, r: 0.44, spread: 5.4, seed: 47 },
    { x: 15.6, z: 16.4, h: 11.8, r: 0.42, spread: 5.5, seed: 59 },
    { x: -9.8, z: 24.5, h: 11.2, r: 0.42, spread: 5.1, seed: 71 },
    { x: 10.4, z: 25.2, h: 10.8, r: 0.38, spread: 4.8, seed: 83 },
  ];

  for (const t of treeSpecs) {
    const built = createAncientTree(mats, {
      height: t.h,
      trunkRadius: t.r,
      canopySpread: t.spread,
      seed: t.seed,
      whitewashed: true,
    });
    built.group.position.set(t.x, 0, t.z);
    treesGroup.add(built.group);
    canopies.push(built.canopy);
  }

  // --- Courtyard Details: Benches & Flower beds ---
  const benchCoords: Array<{ x: number; z: number; rot: number }> = [
    { x: -16.8, z: -8.2, rot: Math.PI / 2 },
    { x: -16.8, z: 0.4, rot: Math.PI / 2 },
    { x: 16.8, z: -2.0, rot: -Math.PI / 2 },
    { x: 16.8, z: 4.5, rot: -Math.PI / 2 },
    { x: -4.2, z: 17.5, rot: 0 },
    { x: 4.2, z: 17.5, rot: 0 },
  ];
  for (const b of benchCoords) {
    const bench = createBench(mats);
    bench.position.set(b.x, 0, b.z);
    bench.rotation.y = b.rot;
    detailsGroup.add(bench);
  }

  // Flower beds flanking Building A steps (Photo 4 & 6)
  const bedL = createFlowerBed(mats, 5.2, 1.4);
  bedL.position.set(-7.5, 0, -12.6);
  const bedR = createFlowerBed(mats, 5.2, 1.4);
  bedR.position.set(7.5, 0, -12.6);
  detailsGroup.add(bedL, bedR);

  return { courtyardGroup, monumentGroup, treesGroup, detailsGroup, flagMesh, canopies };
}

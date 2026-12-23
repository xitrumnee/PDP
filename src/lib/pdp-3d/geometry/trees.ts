import * as THREE from 'three';
import type { MaterialLibrary } from '../materials';

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface TreeBuildOptions {
  height?: number;
  trunkRadius?: number;
  canopySpread?: number;
  leanX?: number;
  leanZ?: number;
  seed?: number;
  whitewashed?: boolean;
}

/**
 * Builds a realistic multi-branching Hanoi dracontomelon (sấu) or ancient courtyard tree
 * with flared roots, optional lime-whitewashed lower trunk, spreading curved boughs,
 * and layered alpha-cutout leaf cluster cards.
 */
export function createAncientTree(
  mats: MaterialLibrary,
  opts: TreeBuildOptions = {}
): { group: THREE.Group; canopy: THREE.Group } {
  const {
    height = 12.5,
    trunkRadius = 0.44,
    canopySpread = 6.0,
    leanX = 0,
    leanZ = 0,
    seed = 101,
    whitewashed = true,
  } = opts;

  const rand = seededRand(seed);
  const group = new THREE.Group();
  const canopy = new THREE.Group();
  group.add(canopy);

  // Curved main trunk using TubeGeometry along a smooth CatmullRomCurve3
  const trunkTopY = height * 0.46;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(leanX * 0.25 + (rand() - 0.5) * 0.25, trunkTopY * 0.35, leanZ * 0.25 + (rand() - 0.5) * 0.25),
    new THREE.Vector3(leanX * 0.65 + (rand() - 0.5) * 0.35, trunkTopY * 0.72, leanZ * 0.65 + (rand() - 0.5) * 0.35),
    new THREE.Vector3(leanX, trunkTopY, leanZ),
  ]);

  const trunkGeo = new THREE.TubeGeometry(curve, 12, trunkRadius, 9, false);
  // Gently taper trunk upward & flare at the base
  const pos = trunkGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, y / trunkTopY));
    const center = curve.getPoint(t);
    const flare = t < 0.16 ? 1 + (0.16 - t) * 2.8 : 1;
    const taper = 1 - t * 0.32;
    const factor = flare * taper;
    pos.setX(i, center.x + (pos.getX(i) - center.x) * factor);
    pos.setZ(i, center.z + (pos.getZ(i) - center.z) * factor);
  }
  trunkGeo.computeVertexNormals();

  const trunkMesh = new THREE.Mesh(
    trunkGeo,
    whitewashed ? mats.barkWhitewashed : mats.barkUpper
  );
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  group.add(trunkMesh);

  // Branch count & spreading canopy
  const branchCount = 4 + Math.floor(rand() * 2);
  const topOrigin = curve.getPoint(1);
  const cardGeo = new THREE.PlaneGeometry(2.6, 2.2);

  for (let b = 0; b < branchCount; b++) {
    const ang = (b / branchCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const reach = canopySpread * (0.62 + rand() * 0.35);
    const endY = height * (0.76 + rand() * 0.22);

    const mid = new THREE.Vector3(
      topOrigin.x + Math.cos(ang) * reach * 0.52 + leanX * 0.25,
      (trunkTopY + endY) * 0.52,
      topOrigin.z + Math.sin(ang) * reach * 0.52 + leanZ * 0.25
    );
    const end = new THREE.Vector3(
      topOrigin.x + Math.cos(ang) * reach + leanX * 0.45,
      endY,
      topOrigin.z + Math.sin(ang) * reach + leanZ * 0.45
    );

    const bCurve = new THREE.CatmullRomCurve3([topOrigin, mid, end]);
    const bGeo = new THREE.TubeGeometry(bCurve, 7, trunkRadius * (0.42 + rand() * 0.14), 6, false);
    const bPos = bGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const approxT = Math.max(
        0,
        Math.min(1, (bPos.getY(i) - topOrigin.y) / Math.max(0.5, end.y - topOrigin.y))
      );
      const c = bCurve.getPoint(approxT);
      const f = 1 - approxT * 0.58;
      bPos.setX(i, c.x + (bPos.getX(i) - c.x) * f);
      bPos.setZ(i, c.z + (bPos.getZ(i) - c.z) * f);
    }
    bGeo.computeVertexNormals();

    const bMesh = new THREE.Mesh(bGeo, mats.barkUpper);
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    canopy.add(bMesh);

    // Dense layered foliage cards clustered around branch mid & end
    const clusterCenters = [mid.clone().lerp(end, 0.45), end];
    for (const cc of clusterCenters) {
      const cardsPerCluster = 7;
      for (let k = 0; k < cardsPerCluster; k++) {
        const card = new THREE.Mesh(cardGeo, mats.leafCard);
        const r = 0.8 + rand() * 1.65;
        const a = rand() * Math.PI * 2;
        const elev = (rand() - 0.3) * 1.4;
        card.position.set(
          cc.x + Math.cos(a) * r,
          cc.y + elev,
          cc.z + Math.sin(a) * r
        );
        const s = 0.95 + rand() * 0.85;
        card.scale.set(s, s, s);
        card.rotation.set(
          (rand() - 0.5) * 1.2,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 0.8
        );
        card.castShadow = true;
        card.receiveShadow = false;
        canopy.add(card);
      }
    }
  }

  // Crown filler clusters
  const crownCenter = new THREE.Vector3(
    topOrigin.x + leanX * 0.3,
    height * 0.88,
    topOrigin.z + leanZ * 0.3
  );
  for (let k = 0; k < 10; k++) {
    const card = new THREE.Mesh(cardGeo, mats.leafCard);
    const a = rand() * Math.PI * 2;
    const d = rand() * canopySpread * 0.42;
    card.position.set(
      crownCenter.x + Math.cos(a) * d,
      crownCenter.y + (rand() - 0.4) * 1.8,
      crownCenter.z + Math.sin(a) * d
    );
    const s = 1.15 + rand() * 0.7;
    card.scale.set(s, s, s);
    card.rotation.set(
      (rand() - 0.5) * 1.0,
      rand() * Math.PI * 2,
      (rand() - 0.5) * 0.8
    );
    card.castShadow = true;
    canopy.add(card);
  }

  return { group, canopy };
}

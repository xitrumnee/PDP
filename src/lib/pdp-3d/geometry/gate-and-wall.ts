import * as THREE from 'three';
import type { MaterialLibrary } from '../materials';

function tagLandmark(obj: THREE.Object3D, landmarkId: string) {
  obj.traverse((child) => {
    child.userData.landmarkId = landmarkId;
  });
}

function createGatePillar(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  // Main shaft
  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 5.2, 1.18),
    mats.stuccoYellow
  );
  shaft.position.y = 2.6;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Subtle recessed base plinth
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.48, 1.36),
    mats.concreteBase
  );
  base.position.y = 0.24;
  g.add(base);

  // Vertical recessed center flute on front face (signature detail in Photo 8!)
  const flute = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 4.3, 0.08),
    mats.stuccoWallBase
  );
  flute.position.set(0, 2.55, 0.58);
  g.add(flute);

  // Flared stepped Art-Deco / Indochine brackets on sides near top (Photo 8!)
  for (const dir of [-1, 1]) {
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.72, 0.86),
      mats.stuccoYellow
    );
    bracket.position.set(dir * 0.68, 3.85, 0);
    bracket.rotation.z = dir * -0.22;
    bracket.castShadow = true;
    g.add(bracket);
  }

  // Stepped crown cap
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(1.34, 0.26, 1.34),
    mats.stuccoYellow
  );
  cap.position.y = 5.3;
  cap.castShadow = true;
  g.add(cap);

  return g;
}

/**
 * Exact double iron gate with bold diagonal A-frame center truss peaking at middle,
 * vertical louvered center strips, and silver pull handles (Photos 8 & 9!).
 */
function createMainIronGate(mats: MaterialLibrary, openingWidth: number): THREE.Group {
  const gate = new THREE.Group();
  const leafW = openingWidth / 2 - 0.08;
  const sideH = 2.65;
  const peakH = 3.55;

  for (const side of [-1, 1]) {
    const leaf = new THREE.Group();

    // Bottom horizontal rail
    const botRail = new THREE.Mesh(
      new THREE.BoxGeometry(leafW, 0.14, 0.1),
      mats.ironDark
    );
    botRail.position.set(side * (leafW / 2 + 0.04), 0.22, 0);
    leaf.add(botRail);

    // Lower solid steel kick plate
    const kick = new THREE.Mesh(
      new THREE.BoxGeometry(leafW, 0.52, 0.06),
      mats.ironDark
    );
    kick.position.set(side * (leafW / 2 + 0.04), 0.52, 0);
    leaf.add(kick);

    // Center tall vertical louvered/slatted panel flanking the seam (Photo 8!)
    const centerPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, peakH - 0.35, 0.08),
      mats.ironDark
    );
    centerPanel.position.set(side * 0.26, (peakH + 0.12) / 2, 0);
    leaf.add(centerPanel);

    // Silver tubular vertical pull handle
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8),
      mats.metalSilver
    );
    handle.position.set(side * 0.14, 1.5, 0.1);
    leaf.add(handle);

    // Top horizontal outer rail
    const topOuter = new THREE.Mesh(
      new THREE.BoxGeometry(leafW * 0.58, 0.12, 0.09),
      mats.ironDark
    );
    topOuter.position.set(side * (leafW * 0.72), sideH, 0);
    leaf.add(topOuter);

    // Bold diagonal A-frame truss bar sloping from center peak down toward outer lower corner
    const diagLen = Math.hypot(leafW * 0.85, peakH - 0.45);
    const diagAngle = Math.atan2(peakH - 0.45, leafW * 0.85);
    const diag = new THREE.Mesh(
      new THREE.BoxGeometry(diagLen, 0.22, 0.11),
      mats.ironDark
    );
    diag.position.set(side * (leafW * 0.46), (peakH + 0.45) / 2 - 0.05, 0);
    diag.rotation.z = side === -1 ? diagAngle : -diagAngle;
    diag.castShadow = true;
    leaf.add(diag);

    // Vertical iron picket bars across leaf
    const picketCount = 11;
    for (let i = 1; i <= picketCount; i++) {
      const px = side * (0.48 + (i / picketCount) * (leafW - 0.52));
      const h = px * side < leafW * 0.45 ? sideH + 0.35 : sideH;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, h, 0.055),
        mats.ironDark
      );
      bar.position.set(px, h / 2 + 0.12, 0);
      leaf.add(bar);
    }

    gate.add(leaf);
  }

  return gate;
}

/**
 * Colorful festive triangular/rectangular flags mounted diagonally along fence (Photos 9, 10, 11).
 */
function createDiagonalFlag(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x3b3f44, metalness: 0.6, roughness: 0.4 })
  );
  pole.position.y = 1.05;
  g.add(pole);

  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 1.05),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      roughness: 0.78,
    })
  );
  flag.position.set(0, 1.68, 0.28);
  flag.rotation.y = Math.PI / 2;
  g.add(flag);
  return g;
}

/**
 * Creates Main Gate #30 + flanking Mural Perimeter Wall along Phố Phan Đình Phùng (Z = +32).
 */
export function createGateAndWall(mats: MaterialLibrary): {
  gateGroup: THREE.Group;
  wallGroup: THREE.Group;
  detailsGroup: THREE.Group;
} {
  const gateGroup = new THREE.Group();
  gateGroup.name = 'main-gate';
  const wallGroup = new THREE.Group();
  wallGroup.name = 'mural-wall';
  const detailsGroup = new THREE.Group();
  const zLine = 32;

  const openingW = 7.4;
  const leftPillar = createGatePillar(mats);
  leftPillar.position.set(-openingW / 2 - 0.59, 0, zLine);
  const rightPillar = createGatePillar(mats);
  rightPillar.position.set(openingW / 2 + 0.59, 0, zLine);
  gateGroup.add(leftPillar, rightPillar);

  // Iconic "30" dark navy address plaque on the right pillar (Photo 8!)
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.62, 0.06),
    mats.addressPlaque
  );
  plaque.position.set(openingW / 2 + 0.59, 2.25, zLine + 0.61);
  gateGroup.add(plaque);

  // Royal Blue School Signboard spanning between pillars
  const signFrame = new THREE.Mesh(
    new THREE.BoxGeometry(openingW + 1.9, 2.02, 0.22),
    mats.ironDark
  );
  signFrame.position.set(0, 4.92, zLine + 0.14);
  signFrame.castShadow = true;
  gateGroup.add(signFrame);

  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(openingW + 1.82, 1.94),
    mats.gateSign
  );
  signFace.position.set(0, 4.92, zLine + 0.26);
  gateGroup.add(signFace);

  // Rear face of signboard so orbit view inside campus looks clean
  const signBack = new THREE.Mesh(
    new THREE.PlaneGeometry(openingW + 1.82, 1.94),
    mats.stuccoWallBase
  );
  signBack.rotation.y = Math.PI;
  signBack.position.set(0, 4.92, zLine + 0.02);
  gateGroup.add(signBack);

  // Symmetrical double A-frame iron gate
  const ironGate = createMainIronGate(mats, openingW);
  ironGate.position.set(0, 0, zLine);
  gateGroup.add(ironGate);

  tagLandmark(gateGroup, 'main-gate');

  // --- Mural Perimeter Wall extending West (-36 to -4.3) and East (+4.3 to +36) ---
  const flagColors = [0xc92c28, 0x2675bd, 0xe2b32d, 0x2b8f54, 0xd86b99];
  const segments: Array<{ start: number; end: number; hasMurals: boolean }> = [
    { start: -35.5, end: -4.4, hasMurals: true },
    { start: 4.4, end: 35.5, hasMurals: true },
  ];

  let muralIdx = 0;
  for (const seg of segments) {
    const span = seg.end - seg.start;
    const bayCount = Math.round(span / 4.4);
    const bayW = span / bayCount;

    for (let i = 0; i < bayCount; i++) {
      const bx = seg.start + bayW * (i + 0.5);

      // Lower solid ochre-yellow wall section
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(bayW - 0.52, 2.35, 0.36),
        mats.stuccoYellow
      );
      wall.position.set(bx, 1.175, zLine);
      wall.castShadow = true;
      wall.receiveShadow = true;
      wallGroup.add(wall);

      // Concrete cap rail
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(bayW - 0.42, 0.14, 0.46),
        mats.stuccoTrimWhite
      );
      cap.position.set(bx, 2.4, zLine);
      wallGroup.add(cap);

      // Wrought-iron fence above the masonry wall
      const fenceH = 0.95;
      const topBar = new THREE.Mesh(
        new THREE.BoxGeometry(bayW - 0.5, 0.06, 0.06),
        mats.ironDark
      );
      topBar.position.set(bx, 2.47 + fenceH, zLine);
      wallGroup.add(topBar);
      for (let p = -6; p <= 6; p++) {
        const picket = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, fenceH, 0.04),
          mats.ironDark
        );
        picket.position.set(bx + p * ((bayW - 0.7) / 12), 2.47 + fenceH / 2, zLine);
        wallGroup.add(picket);
      }

      // Framed old-Hanoi sepia mural painting on exterior street face (+Z)
      if (seg.hasMurals) {
        const muralMat = mats.murals[muralIdx % mats.murals.length];
        muralIdx++;
        const mural = new THREE.Mesh(
          new THREE.PlaneGeometry(bayW - 1.25, 1.62),
          muralMat
        );
        mural.position.set(bx, 1.32, zLine + 0.195);
        wallGroup.add(mural);
      }

      // Festive flags mounted diagonally along fence (Photo 11)
      if (i % 1 === 0) {
        const flag = createDiagonalFlag(flagColors[(i + muralIdx) % flagColors.length]);
        flag.position.set(bx, 2.75, zLine);
        flag.rotation.x = 0.35;
        detailsGroup.add(flag);
      }
    }

    // Square capped fence pillars with black cube glass lanterns (Photo 11!)
    for (let i = 0; i <= bayCount; i++) {
      const px = seg.start + i * bayW;
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 2.85, 0.56),
        mats.stuccoYellow
      );
      pillar.position.set(px, 1.425, zLine);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      wallGroup.add(pillar);

      const lanternFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.42, 0.36),
        mats.ironDark
      );
      lanternFrame.position.set(px, 3.06, zLine);
      wallGroup.add(lanternFrame);

      const lanternGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.32, 0.28),
        mats.lampGlow
      );
      lanternGlow.position.set(px, 3.06, zLine);
      wallGroup.add(lanternGlow);
    }
  }

  // Subtle side & rear perimeter walls (west, east, north boundaries)
  const sideWallGeo = new THREE.BoxGeometry(0.4, 2.6, 68);
  const westWall = new THREE.Mesh(sideWallGeo, mats.stuccoWallBase);
  westWall.position.set(-35.5, 1.3, -2);
  westWall.receiveShadow = true;
  const eastWall = new THREE.Mesh(sideWallGeo, mats.stuccoWallBase);
  eastWall.position.set(35.5, 1.3, -2);
  eastWall.receiveShadow = true;
  const northWall = new THREE.Mesh(
    new THREE.BoxGeometry(71.4, 2.6, 0.4),
    mats.stuccoWallBase
  );
  northWall.position.set(0, 1.3, -36);
  wallGroup.add(westWall, eastWall, northWall);

  tagLandmark(wallGroup, 'mural-wall');

  return { gateGroup, wallGroup, detailsGroup };
}

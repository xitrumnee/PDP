import * as THREE from 'three';
import type { MaterialLibrary } from '../materials';

function tagLandmark(obj: THREE.Object3D, landmarkId: string) {
  obj.traverse((child) => {
    child.userData.landmarkId = landmarkId;
  });
}

/**
 * Helper to create a true arched wall segment with an open semicircular arch cutout.
 */
function createArchedWallGeometry(
  width: number,
  height: number,
  archWidth: number,
  archSpringY: number,
  depth: number
): THREE.ExtrudeGeometry {
  const halfW = width / 2;
  const halfA = archWidth / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(-halfA, 0);
  shape.lineTo(-halfA, archSpringY);
  shape.absarc(0, archSpringY, halfA, Math.PI, 0, true);
  shape.lineTo(halfA, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, height);
  shape.lineTo(-halfW, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a classic French colonial hipped terracotta roof with overhanging eaves and ridge cap.
 */
function createHippedRoof(
  width: number,
  depth: number,
  ridgeHeight: number,
  overhang: number,
  roofMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const hw = width / 2 + overhang;
  const hd = depth / 2 + overhang;
  const ridgeHalfW = Math.max(0.5, hw - hd * 0.92);

  // Build explicit 4-slope hipped roof BufferGeometry
  const positions = new Float32Array([
    // Front slope (facing +Z)
    -hw, 0, hd,  hw, 0, hd,  ridgeHalfW, ridgeHeight, 0,
    -hw, 0, hd,  ridgeHalfW, ridgeHeight, 0,  -ridgeHalfW, ridgeHeight, 0,
    // Back slope (facing -Z)
    hw, 0, -hd,  -hw, 0, -hd,  -ridgeHalfW, ridgeHeight, 0,
    hw, 0, -hd,  -ridgeHalfW, ridgeHeight, 0,  ridgeHalfW, ridgeHeight, 0,
    // Left hip (facing -X)
    -hw, 0, -hd,  -hw, 0, hd,  -ridgeHalfW, ridgeHeight, 0,
    // Right hip (facing +X)
    hw, 0, hd,  hw, 0, -hd,  ridgeHalfW, ridgeHeight, 0,
  ]);

  const uvs = new Float32Array([
    0, 0,  4, 0,  3.2, 1.4,
    0, 0,  3.2, 1.4,  0.8, 1.4,
    0, 0,  4, 0,  3.2, 1.4,
    0, 0,  3.2, 1.4,  0.8, 1.4,
    0, 0,  2, 0,  1, 1.4,
    0, 0,  2, 0,  1, 1.4,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const roofMesh = new THREE.Mesh(geo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Ridge cap beam
  const ridgeCap = new THREE.Mesh(
    new THREE.BoxGeometry(ridgeHalfW * 2 + 0.25, 0.22, 0.28),
    roofMat
  );
  ridgeCap.position.y = ridgeHeight + 0.04;
  group.add(ridgeCap);

  // Fascia board under eaves
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(width + overhang * 2 + 0.08, 0.18, depth + overhang * 2 + 0.08),
    trimMat
  );
  fascia.position.y = -0.06;
  fascia.receiveShadow = true;
  group.add(fascia);

  return group;
}

/**
 * Adds a recessed French-colonial louvered window with frame, glass backing, white sill & lintel.
 */
function createColonialWindow(
  mats: MaterialLibrary,
  w = 1.45,
  h = 2.4,
  hasBrickLintel = false,
  isGreen = false,
  nightLit = false
): THREE.Group {
  const g = new THREE.Group();

  // Dark recessed frame surround
  const surround = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.24, h + 0.18, 0.12),
    mats.stuccoTrimWhite
  );
  surround.position.z = -0.02;
  g.add(surround);

  // Dark inner recess / glass or shutter
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    nightLit ? mats.windowGlassNightLit : mats.windowGlass
  );
  pane.position.z = -0.01;
  g.add(pane);

  // Louvered shutter leaves slightly flanking
  const shutterGeo = new THREE.BoxGeometry(w * 0.48, h - 0.06, 0.06);
  const shutterMat = isGreen ? mats.woodShutterGreen : mats.woodShutter;
  const left = new THREE.Mesh(shutterGeo, shutterMat);
  left.position.set(-w * 0.25, 0, 0.04);
  left.castShadow = true;
  const right = new THREE.Mesh(shutterGeo, shutterMat);
  right.position.set(w * 0.25, 0, 0.04);
  right.castShadow = true;
  g.add(left, right);

  // White sill
  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.36, 0.12, 0.24),
    mats.stuccoTrimWhite
  );
  sill.position.set(0, -h / 2 - 0.05, 0.07);
  sill.castShadow = true;
  g.add(sill);

  // Optional exposed red brick decorative header band (signature 3rd floor detail of Tòa A!)
  if (hasBrickLintel) {
    const brickBand = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.32, 0.28, 0.09),
      mats.brickExposed
    );
    brickBand.position.set(0, h / 2 + 0.22, 0.04);
    g.add(brickBand);
  }

  return g;
}

/**
 * Vintage green PA horn loudspeaker seen in Photos 3 & 4.
 */
function createHornSpeaker(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.36, 12, 1, true),
    mats.stuccoTrimWhite
  );
  cone.rotation.x = Math.PI / 2;
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 0.12, 10),
    mats.concreteBase
  );
  base.rotation.x = Math.PI / 2;
  base.position.z = -0.18;
  g.add(cone, base);
  return g;
}

/**
 * TÒA A — MAIN HERITAGE CENTRAL BUILDING (built 1917)
 * 13 symmetrical bays, real arched open ground arcade with interior corridor,
 * portrait of Phan Đình Phùng on floor 2, red brick lintels on floor 3,
 * white corbelled eaves, red terracotta hipped roof.
 */
export function createBuildingA(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'building-a';

  const bays = 13;
  const bayW = 3.9;
  const totalW = bays * bayW; // 50.7m
  const depth = 11.4;
  const groundH = 4.3;
  const floor2H = 3.9;
  const floor3H = 3.6;
  const totalH = groundH + floor2H + floor3H; // 11.8m
  const corridorDepth = 2.6;
  const plinthH = 0.55;

  // Stepped masonry plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(totalW + 0.8, plinthH, depth + 0.6),
    mats.concreteBase
  );
  plinth.position.set(0, plinthH / 2, 0);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // Main rear volume behind the front arcade corridor (classrooms block)
  const mainBody = new THREE.Mesh(
    new THREE.BoxGeometry(totalW, totalH, depth - corridorDepth),
    mats.stuccoYellow
  );
  mainBody.position.set(0, plinthH + totalH / 2, -corridorDepth / 2);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // Ground floor corridor terrazzo floor & ceiling slab
  const corridorFloor = new THREE.Mesh(
    new THREE.BoxGeometry(totalW, 0.12, corridorDepth + 0.2),
    mats.terrazzoFloor
  );
  corridorFloor.position.set(0, plinthH + 0.04, depth / 2 - corridorDepth / 2);
  corridorFloor.receiveShadow = true;
  group.add(corridorFloor);

  const upperFrontWall = new THREE.Mesh(
    new THREE.BoxGeometry(totalW, floor2H + floor3H, corridorDepth),
    mats.stuccoYellow
  );
  upperFrontWall.position.set(
    0,
    plinthH + groundH + (floor2H + floor3H) / 2,
    depth / 2 - corridorDepth / 2
  );
  upperFrontWall.castShadow = true;
  upperFrontWall.receiveShadow = true;
  group.add(upperFrontWall);

  // Build 13 arched ground-floor arcade bays (true ExtrudeGeometry openings!)
  const archWallGeo = createArchedWallGeometry(bayW, groundH, 2.68, 2.15, 0.52);
  const archRingGeo = new THREE.TorusGeometry(1.38, 0.09, 8, 18, Math.PI);

  for (let i = 0; i < bays; i++) {
    const bx = -totalW / 2 + bayW * (i + 0.5);

    // Front arched facade wall segment
    const archWall = new THREE.Mesh(archWallGeo, mats.stuccoYellow);
    archWall.position.set(bx, plinthH, depth / 2 - 0.26);
    archWall.castShadow = true;
    archWall.receiveShadow = true;
    group.add(archWall);

    // White archivolt trim around each arch (Matches Photo 3 & 4!)
    const archRing = new THREE.Mesh(archRingGeo, mats.stuccoTrimWhite);
    archRing.position.set(bx, plinthH + 2.15, depth / 2 + 0.02);
    group.add(archRing);

    // Keystone
    const keystone = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.34, 0.14),
      mats.stuccoTrimWhite
    );
    keystone.position.set(bx, plinthH + 3.55, depth / 2 + 0.05);
    group.add(keystone);

    // Transverse interior ceiling beam inside corridor (Matches Photo 5!)
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.32, corridorDepth),
      mats.stuccoYellow
    );
    beam.position.set(bx - bayW / 2, plinthH + groundH - 0.16, depth / 2 - corridorDepth / 2);
    group.add(beam);

    // Dark louvered classroom door/window on the back wall of the arcade
    const doorW = i === 6 ? 2.1 : 1.7;
    const doorH = 3.0;
    const innerDoor = new THREE.Mesh(
      new THREE.BoxGeometry(doorW, doorH, 0.1),
      mats.woodShutter
    );
    innerDoor.position.set(bx, plinthH + doorH / 2 + 0.05, depth / 2 - corridorDepth + 0.08);
    group.add(innerDoor);

    // Subtle interior glowing ceiling light puck inside every 2nd bay
    if (i % 2 === 0) {
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.06, 10),
        mats.lampGlow
      );
      lamp.position.set(bx, plinthH + groundH - 0.04, depth / 2 - corridorDepth / 2);
      group.add(lamp);
    }

    // 2nd Floor Window (skip center bay index 6 where Phan Đình Phùng portrait hangs!)
    if (i !== 6) {
      const win2 = createColonialWindow(
        mats,
        1.42,
        2.3,
        false,
        false,
        i % 3 === 0 || i === 4 || i === 8
      );
      win2.position.set(bx, plinthH + groundH + 1.85, depth / 2 + 0.02);
      group.add(win2);
    }

    // 3rd Floor Window with exposed red brick lintel!
    const win3 = createColonialWindow(
      mats,
      1.38,
      2.05,
      true,
      false,
      i === 2 || i === 5 || i === 7 || i === 10
    );
    win3.position.set(bx, plinthH + groundH + floor2H + 1.7, depth / 2 + 0.02);
    group.add(win3);

    // Rear windows so 360° orbit looks authentic from behind too
    const rearWin2 = createColonialWindow(mats, 1.35, 2.2, false, false, false);
    rearWin2.rotation.y = Math.PI;
    rearWin2.position.set(bx, plinthH + groundH + 1.85, -depth / 2 - 0.02);
    group.add(rearWin2);

    const rearWin3 = createColonialWindow(mats, 1.32, 1.95, true, false, false);
    rearWin3.rotation.y = Math.PI;
    rearWin3.position.set(bx, plinthH + groundH + floor2H + 1.7, -depth / 2 - 0.02);
    group.add(rearWin3);

    // Eave dentil corbel brackets (2 per bay)
    for (const off of [-0.95, 0.95]) {
      const corbel = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.34, 0.32),
        mats.stuccoTrimWhite
      );
      corbel.position.set(bx + off, plinthH + totalH - 0.14, depth / 2 + 0.14);
      group.add(corbel);
    }
  }

  // Horizontal crisp white stringcourses / cornices separating floors
  for (const cy of [plinthH + groundH, plinthH + groundH + floor2H, plinthH + totalH]) {
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(totalW + 0.45, 0.24, depth + 0.42),
      mats.stuccoTrimWhite
    );
    cornice.position.set(0, cy, 0);
    cornice.castShadow = true;
    cornice.receiveShadow = true;
    group.add(cornice);
  }

  // Center entrance red-stone steps (4 steps, matches Photo 4 & 6!)
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(6.8 + s * 0.45, 0.16, 0.55 + (3 - s) * 0.42),
      mats.stoneStep
    );
    step.position.set(0, 0.08 + s * 0.14, depth / 2 + 0.72 + (3 - s) * 0.22);
    step.receiveShadow = true;
    step.castShadow = true;
    group.add(step);
  }

  // Twin dark slate display boards flanking the center entrance (Photo 4)
  for (const sx of [-2.4, 2.4]) {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 2.05, 0.12),
      mats.ironDark
    );
    board.position.set(sx, plinthH + 1.45, depth / 2 + 0.16);
    board.castShadow = true;
    group.add(board);
  }

  // Iconic Portrait of Phan Đình Phùng on the 2nd floor center!
  const portraitFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 2.95, 0.14),
    mats.stuccoTrimWhite
  );
  portraitFrame.position.set(0, plinthH + groundH + 1.95, depth / 2 + 0.1);
  portraitFrame.castShadow = true;
  group.add(portraitFrame);

  const portraitFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.92, 2.7),
    mats.portrait
  );
  portraitFace.position.set(0, plinthH + groundH + 1.95, depth / 2 + 0.18);
  group.add(portraitFace);

  // Bulletin boards under green awning along right bays (matches Photo 3 & 4!)
  const bulletinGroup = new THREE.Group();
  const bBoard = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.55, 0.1),
    mats.bulletinBoard
  );
  bBoard.position.set(12.2, plinthH + 1.15, depth / 2 + 0.25);
  const bAwning = new THREE.Mesh(
    new THREE.BoxGeometry(6.1, 0.12, 0.9),
    mats.awningGreen
  );
  bAwning.position.set(12.2, plinthH + 2.02, depth / 2 + 0.55);
  bAwning.rotation.x = 0.22;
  bAwning.castShadow = true;
  bulletinGroup.add(bBoard, bAwning);
  group.add(bulletinGroup);

  // Vertical red school banners flanking right arches (Photo 3)
  for (const rx of [-11.7, 7.8, 19.5]) {
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 2.1), mats.redBanner);
    banner.position.set(rx, plinthH + 1.85, depth / 2 + 0.1);
    group.add(banner);
  }

  // Horn speaker at corner pier
  const speaker = createHornSpeaker(mats);
  speaker.position.set(-totalW / 2 + 2.2, plinthH + groundH - 0.1, depth / 2 + 0.35);
  speaker.rotation.y = 0.45;
  group.add(speaker);

  // Pitched red terracotta hipped roof
  const roof = createHippedRoof(
    totalW,
    depth,
    3.6,
    0.75,
    mats.roofTerracotta,
    mats.stuccoTrimWhite
  );
  roof.position.y = plinthH + totalH + 0.12;
  group.add(roof);

  tagLandmark(group, 'building-a');
  return group;
}

/**
 * TÒA B (West Wing) & TÒA C (East Wing)
 * 3-story U-shape courtyard wings with arched ground-floor arcade, turned balustrades,
 * exposed brick apron panels, louvered dark shutters, and red terracotta hipped roof.
 */
export function createSideWing(
  mats: MaterialLibrary,
  side: 'west' | 'east'
): THREE.Group {
  const group = new THREE.Group();
  const landmarkId = side === 'west' ? 'wing-west' : 'wing-east';
  group.name = landmarkId;

  const bays = 6;
  const bayW = 3.8;
  const length = bays * bayW; // 22.8m
  const depth = 8.4;
  const groundH = 4.2;
  const floor2H = 3.7;
  const floor3H = 3.4;
  const totalH = groundH + floor2H + floor3H; // 11.3m
  const plinthH = 0.48;
  const faceDir = side === 'west' ? 1 : -1; // Facing into central courtyard

  // Plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(depth + 0.5, plinthH, length + 0.4),
    mats.concreteBase
  );
  plinth.position.y = plinthH / 2;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // Main rear body
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(depth - 2.0, totalH, length),
    mats.stuccoYellow
  );
  body.position.set(-faceDir * 1.0, plinthH + totalH / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Upper courtyard-facing wall
  const upperFront = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, floor2H + floor3H, length),
    mats.stuccoYellow
  );
  upperFront.position.set(faceDir * (depth / 2 - 1.0), plinthH + groundH + (floor2H + floor3H) / 2, 0);
  upperFront.castShadow = true;
  upperFront.receiveShadow = true;
  group.add(upperFront);

  // Corridor floor
  const cFloor = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.12, length),
    mats.terrazzoFloor
  );
  cFloor.position.set(faceDir * (depth / 2 - 1.05), plinthH + 0.04, 0);
  cFloor.receiveShadow = true;
  group.add(cFloor);

  const archGeo = createArchedWallGeometry(bayW, groundH, 2.55, 2.1, 0.48);
  const archRingGeo = new THREE.TorusGeometry(1.31, 0.08, 8, 16, Math.PI);

  for (let i = 0; i < bays; i++) {
    const bz = -length / 2 + bayW * (i + 0.5);
    const frontX = faceDir * (depth / 2 - 0.24);

    // Arched opening facing courtyard
    const arch = new THREE.Mesh(archGeo, mats.stuccoYellow);
    arch.position.set(frontX, plinthH, bz);
    arch.rotation.y = faceDir === 1 ? Math.PI / 2 : -Math.PI / 2;
    arch.castShadow = true;
    arch.receiveShadow = true;
    group.add(arch);

    const ring = new THREE.Mesh(archRingGeo, mats.stuccoTrimWhite);
    ring.position.set(faceDir * (depth / 2 + 0.02), plinthH + 2.1, bz);
    ring.rotation.y = faceDir === 1 ? Math.PI / 2 : -Math.PI / 2;
    group.add(ring);

    // Classic concrete balustrade railing between arcade piers (seen in Photo 3!)
    if (i !== 2) {
      const railTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.1, 2.48),
        mats.stuccoTrimWhite
      );
      railTop.position.set(frontX, plinthH + 0.92, bz);
      const railBot = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.1, 2.48),
        mats.stuccoTrimWhite
      );
      railBot.position.set(frontX, plinthH + 0.1, bz);
      group.add(railTop, railBot);
      for (let bal = -3; bal <= 3; bal++) {
        const bMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.06, 0.78, 8),
          mats.stuccoTrimWhite
        );
        bMesh.position.set(frontX, plinthH + 0.5, bz + bal * 0.34);
        group.add(bMesh);
      }
    }

    // Inner classroom door
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 2.8, 1.55),
      mats.woodShutter
    );
    door.position.set(faceDir * (depth / 2 - 1.94), plinthH + 1.45, bz);
    group.add(door);

    // 2nd & 3rd floor windows facing courtyard
    const w2 = createColonialWindow(mats, 1.4, 2.15, false, false, i % 2 === 0);
    w2.rotation.y = faceDir === 1 ? Math.PI / 2 : -Math.PI / 2;
    w2.position.set(faceDir * (depth / 2 + 0.03), plinthH + groundH + 1.8, bz);
    group.add(w2);

    // Exposed brick decorative apron panel under 2nd/3rd floor windows (Photo 3!)
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.78, 1.78),
      mats.brickExposed
    );
    apron.position.set(faceDir * (depth / 2 + 0.02), plinthH + groundH + 0.42, bz);
    group.add(apron);

    const w3 = createColonialWindow(mats, 1.38, 1.95, true, false, i === 1 || i === 4);
    w3.rotation.y = faceDir === 1 ? Math.PI / 2 : -Math.PI / 2;
    w3.position.set(faceDir * (depth / 2 + 0.03), plinthH + groundH + floor2H + 1.65, bz);
    group.add(w3);

    // Outer exterior windows (facing away from courtyard)
    const outW2 = createColonialWindow(mats, 1.32, 2.1, false, false, false);
    outW2.rotation.y = faceDir === 1 ? -Math.PI / 2 : Math.PI / 2;
    outW2.position.set(-faceDir * (depth / 2 + 0.02), plinthH + groundH + 1.8, bz);
    group.add(outW2);

    const outW3 = createColonialWindow(mats, 1.32, 1.9, true, false, false);
    outW3.rotation.y = faceDir === 1 ? -Math.PI / 2 : Math.PI / 2;
    outW3.position.set(-faceDir * (depth / 2 + 0.02), plinthH + groundH + floor2H + 1.65, bz);
    group.add(outW3);
  }

  // Horizontal cornices
  for (const cy of [plinthH + groundH, plinthH + groundH + floor2H, plinthH + totalH]) {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(depth + 0.4, 0.22, length + 0.4),
      mats.stuccoTrimWhite
    );
    c.position.y = cy;
    c.castShadow = true;
    group.add(c);
  }

  // Corner horn loudspeaker (matches Photo 3!)
  const sp = createHornSpeaker(mats);
  sp.position.set(faceDir * (depth / 2 + 0.3), plinthH + groundH - 0.15, length / 2 - 0.6);
  sp.rotation.y = faceDir * 0.8;
  group.add(sp);

  // Hipped terracotta roof rotated along wing length
  const roof = createHippedRoof(
    length,
    depth,
    2.9,
    0.65,
    mats.roofTerracotta,
    mats.stuccoTrimWhite
  );
  roof.rotation.y = Math.PI / 2;
  roof.position.y = plinthH + totalH + 0.12;
  group.add(roof);

  tagLandmark(group, landmarkId);
  return group;
}

/**
 * 2-STORY FRENCH COLONIAL VILLA (Library / Traditional Room)
 * Located immediately inside the left fence behind Gate 30 (Photos 8 & 9).
 */
export function createVillaBlock(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'villa-block';

  const w = 15.5;
  const d = 9.2;
  const h = 7.4;

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.6, 0.45, d + 0.6),
    mats.concreteBase
  );
  plinth.position.y = 0.225;
  plinth.receiveShadow = true;
  group.add(plinth);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    mats.stuccoVilla
  );
  body.position.y = 0.45 + h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Cornices
  for (const cy of [4.15, 7.85]) {
    const corn = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.45, 0.22, d + 0.45),
      mats.stuccoTrimWhite
    );
    corn.position.y = cy;
    group.add(corn);
  }

  // Pale green-slate louvered arched-look colonial windows facing Phan Đình Phùng street (+Z)
  for (const wx of [-5.2, -1.75, 1.75, 5.2]) {
    const w1 = createColonialWindow(mats, 1.45, 2.25, false, true, wx < 0);
    w1.position.set(wx, 2.2, d / 2 + 0.04);
    const w2 = createColonialWindow(mats, 1.45, 2.2, false, true, wx === 1.75);
    w2.position.set(wx, 5.95, d / 2 + 0.04);
    group.add(w1, w2);

    // Classic arched cap molding above villa upper windows
    const cap = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.06, 6, 12, Math.PI),
      mats.stuccoTrimWhite
    );
    cap.position.set(wx, 7.05, d / 2 + 0.08);
    group.add(cap);
  }

  const roof = createHippedRoof(w, d, 2.7, 0.6, mats.roofSlateDark, mats.stuccoTrimWhite);
  roof.position.y = 0.45 + h + 0.1;
  group.add(roof);

  tagLandmark(group, 'villa-block');
  return group;
}

/**
 * Auxiliary structures: Guard booth right of Gate 30 + Covered bicycle shelter (estimated).
 */
export function createAuxiliaryStructures(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'auxiliary-zone';

  // Guard booth immediately inside right side of main gate (visible in Photo 8!)
  const booth = new THREE.Group();
  booth.position.set(6.9, 0, 29.3);
  const bBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.2, 3.0),
    mats.stuccoYellow
  );
  bBody.position.y = 1.6;
  bBody.castShadow = true;
  bBody.receiveShadow = true;
  const bAwning = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 0.14, 1.9),
    mats.roofSlateDark
  );
  bAwning.position.set(0, 2.85, 1.85);
  bAwning.rotation.x = 0.12;
  bAwning.castShadow = true;
  const bWin = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.15),
    mats.windowGlass
  );
  bWin.position.set(0, 1.85, 1.52);
  booth.add(bBody, bAwning, bWin);
  group.add(booth);

  // Covered bicycle shelter along east courtyard edge (estimated from Photo 7 hint)
  const shelter = new THREE.Group();
  shelter.position.set(28.5, 0, 18);
  const sRoof = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.14, 15.5),
    mats.awningGreen
  );
  sRoof.position.y = 2.65;
  sRoof.rotation.z = -0.06;
  sRoof.castShadow = true;
  sRoof.receiveShadow = true;
  shelter.add(sRoof);

  for (const px of [-2.4, 2.4]) {
    for (const pz of [-6.5, -2.2, 2.2, 6.5]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 2.65, 8),
        mats.ironDark
      );
      post.position.set(px, 1.32, pz);
      post.castShadow = true;
      shelter.add(post);
    }
  }
  const sFloor = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.08, 16.0),
    mats.concreteBase
  );
  sFloor.position.y = 0.04;
  sFloor.receiveShadow = true;
  shelter.add(sFloor);
  group.add(shelter);

  tagLandmark(group, 'auxiliary-zone');
  return group;
}

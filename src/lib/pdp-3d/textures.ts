import * as THREE from 'three';

function createSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  stuccoColor: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  villaStuccoColor: THREE.CanvasTexture;
  roofTileColor: THREE.CanvasTexture;
  roofTileBump: THREE.CanvasTexture;
  brickColor: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  woodShutterColor: THREE.CanvasTexture;
  woodShutterBump: THREE.CanvasTexture;
  courtyardColor: THREE.CanvasTexture;
  courtyardBump: THREE.CanvasTexture;
  sidewalkColor: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  asphaltColor: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  basketballCourt: THREE.CanvasTexture;
  gateSign: THREE.CanvasTexture;
  addressPlaque: THREE.CanvasTexture;
  portraitTexture: THREE.CanvasTexture;
  murals: THREE.CanvasTexture[];
  barkWhitewashedColor: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  leafCluster: THREE.CanvasTexture;
  bulletinBoard: THREE.CanvasTexture;
  redBanner: THREE.CanvasTexture;
  vnFlag: THREE.CanvasTexture;
  dispose: () => void;
}

function createStuccoTextures(baseHex: string, darkHex: string, lightHex: string, seed: number) {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBmp, bctx] = makeCanvas(size, size);
  const rand = createSeededRandom(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle blotches for weathered French colonial limewash
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const isLight = rand() > 0.5;
    g.addColorStop(0, isLight ? `${lightHex}22` : `${darkHex}24`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = isLight ? 'rgba(155,155,155,0.12)' : 'rgba(100,100,100,0.12)';
    bctx.beginPath();
    bctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bctx.fill();
  }

  // Fine plaster grain
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 110 + Math.floor(rand() * 40);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(x, y, 2, 2);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(40,25,10,0.035)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Vertical rain patina streaks
  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const w = 3 + rand() * 14;
    const h = 80 + rand() * 240;
    const y = rand() * (size - h);
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, 'rgba(70,48,18,0.09)');
    grad.addColorStop(1, 'rgba(70,48,18,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  }

  return {
    color: configureTexture(cCol, 2, 2, true),
    bump: configureTexture(cBmp, 2, 2, false),
  };
}

function createRoofTileTextures() {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBmp, bctx] = makeCanvas(size, size);
  const rand = createSeededRandom(31);

  ctx.fillStyle = '#9c4331';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  const cols = 16;
  const rows = 14;
  const tw = size / cols;
  const th = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * tw;
      const y = r * th;
      const shade = (rand() - 0.5) * 28;
      const red = Math.min(200, Math.max(115, 162 + shade));
      const grn = Math.min(100, Math.max(48, 70 + shade * 0.5));
      const blu = Math.min(82, Math.max(36, 52 + shade * 0.4));

      const grad = ctx.createLinearGradient(x, y, x + tw, y);
      grad.addColorStop(0, `rgb(${red - 24},${grn - 14},${blu - 10})`);
      grad.addColorStop(0.5, `rgb(${red + 12},${grn + 8},${blu + 6})`);
      grad.addColorStop(1, `rgb(${red - 28},${grn - 16},${blu - 12})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, tw, th - 2);

      // Shadow lip below each row
      ctx.fillStyle = 'rgba(35,14,8,0.42)';
      ctx.fillRect(x, y + th - 4, tw, 4);

      const bgrad = bctx.createLinearGradient(x, y, x + tw, y);
      bgrad.addColorStop(0, '#3a3a3a');
      bgrad.addColorStop(0.5, '#d8d8d8');
      bgrad.addColorStop(1, '#303030');
      bctx.fillStyle = bgrad;
      bctx.fillRect(x, y, tw, th - 3);
      bctx.fillStyle = '#181818';
      bctx.fillRect(x, y + th - 3, tw, 3);
    }
  }

  return {
    color: configureTexture(cCol, 6, 3, true),
    bump: configureTexture(cBmp, 6, 3, false),
  };
}

function createBrickTextures() {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBmp, bctx] = makeCanvas(size, size);
  const rand = createSeededRandom(55);

  ctx.fillStyle = '#c9bda8';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, size, size);

  const rows = 10;
  const cols = 4;
  const bh = size / rows;
  const bw = size / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + off + 2;
      const y = r * bh + 2;
      const d = (rand() - 0.5) * 26;
      ctx.fillStyle = `rgb(${156 + d},${74 + d * 0.5},${50 + d * 0.4})`;
      ctx.fillRect(x, y, bw - 4, bh - 4);
      bctx.fillStyle = `rgb(${195 + d},${195 + d},${195 + d})`;
      bctx.fillRect(x, y, bw - 4, bh - 4);
    }
  }

  return {
    color: configureTexture(cCol, 2, 1, true),
    bump: configureTexture(cBmp, 2, 1, false),
  };
}

function createWoodShutterTextures() {
  const [cCol, ctx] = makeCanvas(256, 512);
  const [cBmp, bctx] = makeCanvas(256, 512);

  ctx.fillStyle = '#332820';
  ctx.fillRect(0, 0, 256, 512);
  bctx.fillStyle = '#666666';
  bctx.fillRect(0, 0, 256, 512);

  // Outer frame
  ctx.strokeStyle = '#241b15';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 238, 494);

  // Center divider
  ctx.fillStyle = '#221a14';
  ctx.fillRect(122, 0, 12, 512);

  // Horizontal louvered slats
  for (let y = 26; y < 486; y += 12) {
    ctx.fillStyle = '#47382d';
    ctx.fillRect(20, y, 96, 6);
    ctx.fillRect(140, y, 96, 6);
    ctx.fillStyle = '#1d1610';
    ctx.fillRect(20, y + 6, 96, 4);
    ctx.fillRect(140, y + 6, 96, 4);

    bctx.fillStyle = '#d4d4d4';
    bctx.fillRect(20, y, 96, 6);
    bctx.fillRect(140, y, 96, 6);
    bctx.fillStyle = '#222222';
    bctx.fillRect(20, y + 6, 96, 4);
    bctx.fillRect(140, y + 6, 96, 4);
  }

  return {
    color: configureTexture(cCol, 1, 1, true),
    bump: configureTexture(cBmp, 1, 1, false),
  };
}

function createCourtyardTextures() {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBmp, bctx] = makeCanvas(size, size);
  const rand = createSeededRandom(88);

  ctx.fillStyle = '#9e9b91';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#454545';
  bctx.fillRect(0, 0, size, size);

  const grid = 8;
  const s = size / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const v = (rand() - 0.5) * 20;
      const warm = (r + c) % 2 === 0 ? 4 : -4;
      ctx.fillStyle = `rgb(${182 + v + warm},${176 + v},${162 + v - warm})`;
      ctx.fillRect(c * s + 2, r * s + 2, s - 4, s - 4);

      bctx.fillStyle = `rgb(${190 + v * 0.5},${190 + v * 0.5},${190 + v * 0.5})`;
      bctx.fillRect(c * s + 2, r * s + 2, s - 4, s - 4);
    }
  }

  // Scattered fallen golden-brown leaves (subtle courtyard atmosphere from Photos 3 & 4)
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const ang = rand() * Math.PI * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = rand() > 0.45 ? 'rgba(186,154,68,0.52)' : 'rgba(140,108,42,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3 + rand() * 3.5, 1.8 + rand() * 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return {
    color: configureTexture(cCol, 14, 14, true),
    bump: configureTexture(cBmp, 14, 14, false),
  };
}

function createSidewalkTextures() {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBmp, bctx] = makeCanvas(size, size);
  const rand = createSeededRandom(123);

  ctx.fillStyle = '#8b837c';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 12;
  const bw = size / cols;
  const bh = size / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const v = (rand() - 0.5) * 18;
      // Slightly warm pinkish-gray Hanoi sidewalk pavers seen in Photos 10 & 12
      ctx.fillStyle = `rgb(${168 + v},${154 + v},${148 + v})`;
      ctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
      bctx.fillStyle = '#c8c8c8';
      bctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }

  // Iconic fallen yellow dracontomelon (sấu) leaves on Phan Dinh Phung sidewalk!
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = rand() > 0.3 ? 'rgba(196,178,62,0.72)' : 'rgba(148,142,46,0.6)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.2 + rand() * 3, 1.8 + rand() * 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return {
    color: configureTexture(cCol, 24, 3, true),
    bump: configureTexture(cBmp, 24, 3, false),
  };
}

function createAsphaltTextures() {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBmp, bctx] = makeCanvas(size, size);
  const rand = createSeededRandom(204);

  ctx.fillStyle = '#474a4f';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 12000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 56 + Math.floor(rand() * 38);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
    ctx.fillRect(x, y, 2, 2);
    const bv = 90 + Math.floor(rand() * 80);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear bands
  ctx.fillStyle = 'rgba(28,30,34,0.18)';
  ctx.fillRect(0, 90, size, 48);
  ctx.fillRect(0, 370, size, 48);

  return {
    color: configureTexture(cCol, 12, 1, true),
    bump: configureTexture(cBmp, 12, 1, false),
  };
}

function createBasketballCourtTexture() {
  const [canvas, ctx] = makeCanvas(1024, 640);
  // Terracotta red perimeter runoff (matches Photo 6!)
  ctx.fillStyle = '#b45c4c';
  ctx.fillRect(0, 0, 1024, 640);

  // Subtle paint texture
  const rand = createSeededRandom(77);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(rand() * 1024, rand() * 640, 4, 4);
  }

  // Sage-green court interior
  ctx.fillStyle = '#5e825a';
  ctx.fillRect(58, 52, 908, 536);

  // White boundary lines
  ctx.strokeStyle = '#ece8d8';
  ctx.lineWidth = 6;
  ctx.strokeRect(58, 52, 908, 536);

  // Half court line
  ctx.beginPath();
  ctx.moveTo(512, 52);
  ctx.lineTo(512, 588);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(512, 320, 68, 0, Math.PI * 2);
  ctx.stroke();

  // Left & Right paint keys
  ctx.strokeRect(58, 224, 172, 192);
  ctx.strokeRect(794, 224, 172, 192);

  // Subtle yellow free throw arcs (seen in Photo 6!)
  ctx.strokeStyle = '#e5cf62';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(230, 320, 64, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(794, 320, 64, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();

  // 3-point arcs
  ctx.strokeStyle = '#ece8d8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(110, 320, 210, -Math.PI * 0.44, Math.PI * 0.44);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(914, 320, 210, Math.PI * 0.56, Math.PI * 1.44);
  ctx.stroke();

  return configureTexture(canvas, 1, 1, true);
}

function createGateSignTexture() {
  const [canvas, ctx] = makeCanvas(1400, 310);

  // Royal blue signboard background matching Photos 8 & 9
  const grad = ctx.createLinearGradient(0, 0, 0, 310);
  grad.addColorStop(0, '#2c78d6');
  grad.addColorStop(0.55, '#1d5eb5');
  grad.addColorStop(1, '#123e84');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1400, 310);

  // Dark bottom address bar
  ctx.fillStyle = '#0d2c60';
  ctx.fillRect(0, 260, 1400, 50);

  // School crest / shield on the left
  ctx.save();
  ctx.translate(150, 134);
  ctx.fillStyle = '#eaf1fc';
  ctx.beginPath();
  ctx.moveTo(-64, -76);
  ctx.lineTo(64, -76);
  ctx.lineTo(60, 20);
  ctx.quadraticCurveTo(0, 88, 0, 88);
  ctx.quadraticCurveTo(0, 88, -60, 20);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#184e9e';
  ctx.beginPath();
  ctx.moveTo(-54, -66);
  ctx.lineTo(54, -66);
  ctx.lineTo(50, 16);
  ctx.quadraticCurveTo(0, 74, 0, 74);
  ctx.quadraticCurveTo(0, 74, -50, 16);
  ctx.closePath();
  ctx.fill();

  // Stylized open book inside crest
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-34, -22);
  ctx.quadraticCurveTo(-14, -32, 0, -14);
  ctx.quadraticCurveTo(14, -32, 34, -22);
  ctx.lineTo(34, 24);
  ctx.quadraticCurveTo(14, 14, 0, 32);
  ctx.quadraticCurveTo(-14, 14, -34, 24);
  ctx.closePath();
  ctx.stroke();

  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText('PĐP', 0, -34);
  ctx.restore();

  // Header line
  ctx.fillStyle = '#f5f8ff';
  ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TRƯỜNG TRUNG HỌC PHỔ THÔNG', 785, 86);

  // Main raised 3D-style red-white title: PHAN ĐÌNH PHÙNG
  ctx.font = '900 108px "Segoe UI", Arial, sans-serif';
  ctx.lineJoin = 'round';
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText('PHAN ĐÌNH PHÙNG', 790, 208);
  // Crisp white outline
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeText('PHAN ĐÌNH PHÙNG', 785, 202);
  // Deep red-crimson face
  ctx.fillStyle = '#be2622';
  ctx.fillText('PHAN ĐÌNH PHÙNG', 785, 202);

  // Address strip
  ctx.fillStyle = '#edf3ff';
  ctx.font = '600 26px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ĐC: 30 PHAN ĐÌNH PHÙNG - BA ĐÌNH - HÀ NỘI', 40, 294);
  ctx.textAlign = 'right';
  ctx.fillText('THÀNH LẬP 1973', 1360, 294);

  const tex = configureTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createAddressPlaqueTexture() {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#182b4d';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#e9edf5';
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, 232, 232);

  ctx.fillStyle = '#f5f7fb';
  ctx.font = 'bold 126px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('30', 128, 122);

  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('PHAN ĐÌNH PHÙNG', 128, 206);

  const tex = configureTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createPortraitTexture() {
  const [canvas, ctx] = makeCanvas(256, 360);
  // Soft blue background frame matching Photo 4
  const bg = ctx.createLinearGradient(0, 0, 0, 360);
  bg.addColorStop(0, '#9ac0d8');
  bg.addColorStop(1, '#6a9ab8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 360);

  // Inner subtle vignette border
  ctx.strokeStyle = '#eef4f8';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 244, 348);

  // Traditional scholar robe silhouette (Phan Đình Phùng)
  ctx.fillStyle = '#25323d';
  ctx.beginPath();
  ctx.moveTo(46, 354);
  ctx.quadraticCurveTo(56, 246, 128, 238);
  ctx.quadraticCurveTo(200, 246, 210, 354);
  ctx.closePath();
  ctx.fill();

  // Collar
  ctx.fillStyle = '#e2dcd0';
  ctx.beginPath();
  ctx.moveTo(106, 238);
  ctx.lineTo(128, 276);
  ctx.lineTo(150, 238);
  ctx.closePath();
  ctx.fill();

  // Face oval
  ctx.fillStyle = '#d4b496';
  ctx.beginPath();
  ctx.ellipse(128, 168, 46, 58, 0, 0, Math.PI * 2);
  ctx.fill();

  // Traditional turban / khăn xếp
  ctx.fillStyle = '#222327';
  ctx.beginPath();
  ctx.ellipse(128, 118, 52, 26, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(76, 114, 104, 24);
  ctx.strokeStyle = '#383b42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(82, 122);
  ctx.lineTo(174, 122);
  ctx.moveTo(80, 130);
  ctx.lineTo(176, 130);
  ctx.stroke();

  // Dignity features (soft sepia painting style)
  ctx.fillStyle = '#4a3d33';
  ctx.beginPath();
  ctx.ellipse(110, 162, 6, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(146, 162, 6, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c4b3d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 162);
  ctx.lineTo(126, 184);
  ctx.moveTo(112, 198);
  ctx.quadraticCurveTo(128, 206, 144, 198);
  ctx.stroke();

  // Subtle goatee beard
  ctx.fillStyle = '#3a322c';
  ctx.beginPath();
  ctx.moveTo(116, 208);
  ctx.quadraticCurveTo(128, 232, 140, 208);
  ctx.closePath();
  ctx.fill();

  // Name strip
  ctx.fillStyle = 'rgba(20,42,68,0.85)';
  ctx.fillRect(12, 314, 232, 34);
  ctx.fillStyle = '#f2ede0';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PHAN ĐÌNH PHÙNG', 128, 336);

  const tex = configureTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createMuralTexture(scene: 'citadel' | 'bridge' | 'lake'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 300);

  // Sepia watercolor parchment base matching Photo 11
  const sky = ctx.createLinearGradient(0, 0, 0, 210);
  sky.addColorStop(0, '#c8be9d');
  sky.addColorStop(1, '#ede3c6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 300);

  // Ground
  ctx.fillStyle = '#b49e74';
  ctx.fillRect(0, 198, 512, 102);

  if (scene === 'citadel') {
    // Đoan Môn / Hoàng Thành Thăng Long silhouette
    ctx.fillStyle = '#6f5940';
    ctx.fillRect(68, 134, 376, 68);
    // Curved watchtower pavilion
    ctx.fillStyle = '#5a4632';
    ctx.fillRect(216, 78, 80, 58);
    ctx.beginPath();
    ctx.moveTo(192, 82);
    ctx.lineTo(256, 52);
    ctx.lineTo(320, 82);
    ctx.closePath();
    ctx.fill();
    // Arches
    ctx.fillStyle = '#2d2116';
    for (const ax of [120, 186, 256, 326, 392]) {
      const aw = ax === 256 ? 26 : 18;
      ctx.beginPath();
      ctx.arc(ax, 174, aw, Math.PI, 0);
      ctx.lineTo(ax + aw, 202);
      ctx.lineTo(ax - aw, 202);
      ctx.closePath();
      ctx.fill();
    }
  } else if (scene === 'bridge') {
    // Cầu Long Biên steel trusses over Red River
    ctx.fillStyle = '#9c9278';
    ctx.fillRect(0, 195, 512, 105);
    ctx.strokeStyle = '#4e3f2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 166);
    ctx.lineTo(512, 166);
    ctx.stroke();
    for (let x = 20; x < 500; x += 96) {
      ctx.fillStyle = '#5f4d3b';
      ctx.fillRect(x, 166, 16, 58);
      ctx.beginPath();
      ctx.moveTo(x + 8, 166);
      ctx.quadraticCurveTo(x + 56, 98, x + 104, 166);
      ctx.stroke();
    }
  } else {
    // Hồ Hoàn Kiếm & Tháp Rùa
    ctx.fillStyle = '#a89f85';
    ctx.fillRect(0, 182, 512, 118);
    // Island
    ctx.fillStyle = '#736244';
    ctx.beginPath();
    ctx.ellipse(256, 192, 86, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Turtle tower
    ctx.fillStyle = '#524231';
    ctx.fillRect(228, 134, 56, 56);
    ctx.fillRect(236, 106, 40, 28);
    ctx.beginPath();
    ctx.moveTo(222, 108);
    ctx.lineTo(256, 86);
    ctx.lineTo(290, 108);
    ctx.closePath();
    ctx.fill();
  }

  // Soft watercolor wash vignette
  const vig = ctx.createRadialGradient(256, 150, 90, 256, 150, 290);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(84,60,34,0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 512, 300);

  // Ornate painted frame border
  ctx.strokeStyle = '#6c3f22';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 490, 278);
  ctx.strokeStyle = '#9e7238';
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 22, 468, 256);

  const tex = configureTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createBarkTextures() {
  const [cCol, ctx] = makeCanvas(256, 512);
  const [cBmp, bctx] = makeCanvas(256, 512);
  const rand = createSeededRandom(402);

  // Upper rugged dark brown bark
  ctx.fillStyle = '#4e3f33';
  ctx.fillRect(0, 0, 256, 512);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 512;
    const h = 18 + rand() * 50;
    const w = 3 + rand() * 8;
    const v = (rand() - 0.5) * 32;
    ctx.fillStyle = `rgb(${76 + v},${62 + v},${50 + v})`;
    ctx.fillRect(x, y, w, h);
    const bv = 120 + Math.floor(v * 2.5);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, w, h);
  }

  // Iconic Hanoi lime-whitewashed lower trunk (bottom ~30% of UV)
  ctx.fillStyle = '#ebe7dc';
  ctx.fillRect(0, 352, 256, 160);
  // Subtle organic brush edge
  for (let x = 0; x < 256; x += 6) {
    const h = rand() * 14;
    ctx.fillStyle = '#ebe7dc';
    ctx.fillRect(x, 344 + h * 0.5, 6, 16);
  }
  // Light weathering near soil
  const dirt = ctx.createLinearGradient(0, 460, 0, 512);
  dirt.addColorStop(0, 'rgba(92,82,66,0)');
  dirt.addColorStop(1, 'rgba(92,82,66,0.45)');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, 460, 256, 52);

  const color = configureTexture(cCol, 1, 1, true);
  color.wrapT = THREE.ClampToEdgeWrapping;
  const bump = configureTexture(cBmp, 1, 1, false);
  bump.wrapT = THREE.ClampToEdgeWrapping;
  return { color, bump };
}

function createLeafClusterTexture() {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rand = createSeededRandom(912);
  ctx.clearRect(0, 0, 256, 256);

  for (let i = 0; i < 65; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * 92;
    const x = 128 + Math.cos(ang) * dist;
    const y = 128 + Math.sin(ang) * dist;
    const r = 16 + rand() * 20;
    const g = 104 + Math.floor(rand() * 58);
    const rb = 44 + Math.floor(rand() * 34);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = `rgb(${rb},${g},${30 + Math.floor(rand() * 20)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = configureTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createBulletinBoardTexture() {
  const [canvas, ctx] = makeCanvas(512, 220);
  // Left half: green chalkboard; Right half: white announcement board (matches Photo 3!)
  ctx.fillStyle = '#2f5a43';
  ctx.fillRect(0, 0, 252, 220);
  ctx.fillStyle = '#e7ece8';
  ctx.fillRect(260, 0, 252, 220);
  // Frame
  ctx.strokeStyle = '#536264';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 210);
  ctx.fillStyle = '#536264';
  ctx.fillRect(250, 0, 12, 220);

  // Subtle notice sheets
  ctx.fillStyle = '#f8f5ec';
  ctx.fillRect(284, 30, 84, 118);
  ctx.fillRect(390, 34, 96, 106);
  ctx.fillStyle = '#73b3a6';
  ctx.fillRect(284, 160, 96, 40);
  ctx.fillStyle = 'rgba(240,248,240,0.45)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(28, 42 + i * 28, 178, 8);
  }

  const tex = configureTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createRedBannerTexture() {
  const [canvas, ctx] = makeCanvas(128, 384);
  ctx.fillStyle = '#c42c24';
  ctx.fillRect(0, 0, 128, 384);
  ctx.strokeStyle = '#e5bd4a';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 112, 368);
  ctx.fillStyle = '#f7d863';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THPT', 64, 70);
  ctx.fillText('PHAN', 64, 110);
  ctx.fillText('ĐÌNH', 64, 146);
  ctx.fillText('PHÙNG', 64, 182);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('1973 - 2026', 64, 240);
  const tex = configureTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createVietnamFlagTexture() {
  const [canvas, ctx] = makeCanvas(300, 200);
  ctx.fillStyle = '#da251d';
  ctx.fillRect(0, 0, 300, 200);
  ctx.fillStyle = '#ffcd00';
  ctx.beginPath();
  const cx = 150;
  const cy = 100;
  const outerR = 56;
  const innerR = 22;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  const tex = configureTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createTextureBundle(): TextureBundle {
  const stucco = createStuccoTextures('#dfaf47', '#b98324', '#f2cf78', 11);
  const villaStucco = createStuccoTextures('#eae0c6', '#c9bc9a', '#f7f2e3', 29);
  const roof = createRoofTileTextures();
  const brick = createBrickTextures();
  const shutter = createWoodShutterTextures();
  const courtyard = createCourtyardTextures();
  const sidewalk = createSidewalkTextures();
  const asphalt = createAsphaltTextures();
  const basketballCourt = createBasketballCourtTexture();
  const gateSign = createGateSignTexture();
  const addressPlaque = createAddressPlaqueTexture();
  const portraitTexture = createPortraitTexture();
  const murals = [
    createMuralTexture('citadel'),
    createMuralTexture('bridge'),
    createMuralTexture('lake'),
  ];
  const bark = createBarkTextures();
  const leafCluster = createLeafClusterTexture();
  const bulletinBoard = createBulletinBoardTexture();
  const redBanner = createRedBannerTexture();
  const vnFlag = createVietnamFlagTexture();

  const all: THREE.Texture[] = [
    stucco.color,
    stucco.bump,
    villaStucco.color,
    roof.color,
    roof.bump,
    brick.color,
    brick.bump,
    shutter.color,
    shutter.bump,
    courtyard.color,
    courtyard.bump,
    sidewalk.color,
    sidewalk.bump,
    asphalt.color,
    asphalt.bump,
    basketballCourt,
    gateSign,
    addressPlaque,
    portraitTexture,
    ...murals,
    bark.color,
    bark.bump,
    leafCluster,
    bulletinBoard,
    redBanner,
    vnFlag,
  ];

  return {
    stuccoColor: stucco.color,
    stuccoBump: stucco.bump,
    villaStuccoColor: villaStucco.color,
    roofTileColor: roof.color,
    roofTileBump: roof.bump,
    brickColor: brick.color,
    brickBump: brick.bump,
    woodShutterColor: shutter.color,
    woodShutterBump: shutter.bump,
    courtyardColor: courtyard.color,
    courtyardBump: courtyard.bump,
    sidewalkColor: sidewalk.color,
    sidewalkBump: sidewalk.bump,
    asphaltColor: asphalt.color,
    asphaltBump: asphalt.bump,
    basketballCourt,
    gateSign,
    addressPlaque,
    portraitTexture,
    murals,
    barkWhitewashedColor: bark.color,
    barkBump: bark.bump,
    leafCluster,
    bulletinBoard,
    redBanner,
    vnFlag,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}

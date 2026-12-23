import * as THREE from 'three'

export type AtelierStyleId = 'side-part' | 'textured-crop' | 'korean-layer' | 'wolf-cut'
export type AtelierDebugView = 'normal' | 'cap' | 'wireframe' | 'occluder'

export interface SalonColor {
  hex: string
  name: string
  gradient: string
}

export const SALON_COLORS: SalonColor[] = [
  { hex: '#191513', name: 'Đen tự nhiên', gradient: 'linear-gradient(135deg,#2c2522,#100d0c)' },
  { hex: '#2b1d16', name: 'Nâu espresso', gradient: 'linear-gradient(135deg,#432d22,#1b110c)' },
  { hex: '#3e281d', name: 'Nâu socola', gradient: 'linear-gradient(135deg,#5a3b2b,#281912)' },
  { hex: '#5d3b27', name: 'Nâu hạt dẻ', gradient: 'linear-gradient(135deg,#7e5338,#42291a)' },
  { hex: '#5c5955', name: 'Khói lạnh', gradient: 'linear-gradient(135deg,#837f7a,#3f3d3a)' },
  { hex: '#8b6239', name: 'Vàng caramel', gradient: 'linear-gradient(135deg,#b38350,#634325)' },
  { hex: '#a8a196', name: 'Bạch kim tro', gradient: 'linear-gradient(135deg,#ccc6bc,#817b72)' },
]

export const ATELIER_STYLES: { id: AtelierStyleId; label: string }[] = [
  { id: 'textured-crop', label: 'Textured Crop' },
  { id: 'korean-layer', label: 'Layer Hàn Quốc' },
  { id: 'side-part', label: 'Side Part 7/3' },
  { id: 'wolf-cut', label: 'Wolf Cut' },
]

// ==================== MATH & RNG HELPERS ====================
function createRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}

function gauss(x: number, mu: number, sigma: number) {
  const d = (x - mu) / sigma
  return Math.exp(-0.5 * d * d)
}

// ==================== UNIFIED ANATOMICAL HEAD COORDINATE ====================
export const HEAD_CENTER = new THREE.Vector3(0, 0, 0)

export function evalHeadRadius(dir: THREE.Vector3, includeSculpt = true) {
  const rx = 0.104
  const ry = 0.145
  const rz = 0.122

  const invEllip = Math.sqrt(
    (dir.x * dir.x) / (rx * rx) +
      (dir.y * dir.y) / (ry * ry) +
      (dir.z * dir.z) / (rz * rz)
  )
  let r = 1.0 / invEllip

  if (!includeSculpt) return r

  const x = dir.x
  const y = dir.y
  const z = dir.z
  const az = Math.atan2(x, z)
  const absAz = Math.abs(az)

  // Occiput fullness
  r += 0.008 * smoothstep(-0.1, 1.0, -z) * gauss(y, 0.08, 0.42)

  // Lower jaw tapering to rounded chin
  const lowerMask = smoothstep(-0.08, -0.82, y)
  r -= lowerMask * (0.011 + 0.014 * (1 - smoothstep(0.0, 0.85, z)))

  // Subtle temple flatness
  r -= 0.004 * gauss(absAz, 1.15, 0.34) * gauss(y, 0.25, 0.25)

  // Facial sculpt on front hemisphere
  if (z > 0.12) {
    r += 0.0045 * gauss(absAz, 0.22, 0.22) * gauss(y, 0.24, 0.085)
    r -= 0.0072 * gauss(absAz, 0.27, 0.14) * gauss(y, 0.08, 0.09)
    r += 0.0052 * gauss(absAz, 0.56, 0.2) * gauss(y, -0.06, 0.13)
    r += 0.011 * gauss(absAz, 0.0, 0.085) * gauss(y, -0.04, 0.14)
    r += 0.014 * gauss(absAz, 0.0, 0.088) * gauss(y, -0.17, 0.068)
    r += 0.0048 * gauss(absAz, 0.0, 0.18) * gauss(y, -0.34, 0.04)
    r -= 0.0022 * gauss(absAz, 0.0, 0.15) * gauss(y, -0.39, 0.02)
    r += 0.0045 * gauss(absAz, 0.0, 0.15) * gauss(y, -0.44, 0.04)
    r += 0.0065 * gauss(absAz, 0.0, 0.18) * gauss(y, -0.62, 0.11)
  }

  return r
}

function getHeadSurfacePoint(theta: number, phi: number, extraOffset = 0, includeSculpt = true) {
  const sinP = Math.sin(phi)
  const dir = new THREE.Vector3(
    sinP * Math.sin(theta),
    Math.cos(phi),
    sinP * Math.cos(theta)
  )
  const r = evalHeadRadius(dir, includeSculpt) + extraOffset
  return dir.multiplyScalar(r)
}

function getHeadPointFromDir(dir: THREE.Vector3, extraOffset = 0, includeSculpt = true) {
  const d = dir.clone().normalize()
  const r = evalHeadRadius(d, includeSculpt) + extraOffset
  return d.multiplyScalar(r)
}

function hairlineMask(dir: THREE.Vector3) {
  const x = dir.x
  const y = dir.y
  const z = dir.z
  const az = Math.atan2(x, z)
  const absAz = Math.abs(az)

  if (y > 0.56) return 1.0

  const foreheadLimit = 0.25 + 0.12 * Math.cos(absAz * 1.5)
  const backWrap = smoothstep(0.2, 1.0, -z)
  const sideburn = gauss(absAz, 1.24, 0.22) * smoothstep(-0.22, 0.06, y)

  const lowerLimit = lerp(foreheadLimit, -0.44, backWrap)
  const templeDip = 0.16 * gauss(absAz, 1.08, 0.26)
  const m = smoothstep(lowerLimit - templeDip - 0.08, lowerLimit - templeDip + 0.06, y)

  const behindEarCut = gauss(absAz, 1.58, 0.16) * gauss(y, -0.04, 0.18)
  return clamp(Math.max(m, sideburn * 0.72) - behindEarCut * 0.85, 0, 1)
}

function buildHeadMesh(segU = 64, segV = 48, extraOffset = 0, includeSculpt = true) {
  const geo = new THREE.BufferGeometry()
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let j = 0; j <= segV; j++) {
    const v = j / segV
    const phi = 0.004 + v * (Math.PI - 0.008)
    for (let i = 0; i <= segU; i++) {
      const u = i / segU
      const theta = (u - 0.5) * Math.PI * 2
      const p = getHeadSurfacePoint(theta, phi, extraOffset, includeSculpt)
      positions.push(p.x, p.y, p.z)
      uvs.push(u, 1 - v)
    }
  }

  const row = segU + 1
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * row + i
      const b = a + 1
      const c = a + row
      const d = c + 1
      indices.push(a, c, b, b, c, d)
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function createSkinTextures() {
  const S = 512
  const cA = document.createElement('canvas')
  const cR = document.createElement('canvas')
  cA.width = cR.width = S
  cA.height = cR.height = S
  const gA = cA.getContext('2d')!
  const gR = cR.getContext('2d')!

  gA.fillStyle = '#e6c1a8'
  gA.fillRect(0, 0, S, S)
  gR.fillStyle = 'rgb(186,186,186)'
  gR.fillRect(0, 0, S, S)

  const spots = [
    { x: 0.415 * S, y: 0.525 * S, r: 58, col: 'rgba(216,138,120,0.22)' },
    { x: 0.585 * S, y: 0.525 * S, r: 58, col: 'rgba(216,138,120,0.22)' },
    { x: 0.455 * S, y: 0.465 * S, r: 28, col: 'rgba(170,126,104,0.22)' },
    { x: 0.545 * S, y: 0.465 * S, r: 28, col: 'rgba(170,126,104,0.22)' },
    { x: 0.5 * S, y: 0.56 * S, r: 22, col: 'rgba(182,130,108,0.18)' },
    { x: 0.5 * S, y: 0.625 * S, r: 24, col: 'rgba(186,104,96,0.44)' },
  ]
  spots.forEach((sp) => {
    const grad = gA.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, sp.r)
    grad.addColorStop(0, sp.col)
    grad.addColorStop(1, 'rgba(230,193,168,0)')
    gA.fillStyle = grad
    gA.beginPath()
    gA.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2)
    gA.fill()
  })

  const rand = createRng(7711)
  for (let i = 0; i < 2400; i++) {
    const px = rand() * S
    const py = rand() * S
    gA.fillStyle = `rgba(195,152,126,${(rand() * 0.06).toFixed(3)})`
    gA.fillRect(px, py, 2, 2)
  }

  const map = new THREE.CanvasTexture(cA)
  map.colorSpace = THREE.SRGBColorSpace
  const roughnessMap = new THREE.CanvasTexture(cR)
  return { map, roughnessMap }
}

function createIrisTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#f2efec'
  g.fillRect(0, 0, 128, 128)
  const ig = g.createRadialGradient(64, 64, 5, 64, 64, 30)
  ig.addColorStop(0.0, '#0b0908')
  ig.addColorStop(0.35, '#1b120e')
  ig.addColorStop(0.75, '#422c20')
  ig.addColorStop(0.95, '#1f1510')
  ig.addColorStop(1.0, 'rgba(242,239,236,0)')
  g.fillStyle = ig
  g.beginPath()
  g.arc(64, 64, 31, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = 'rgba(255,255,255,0.92)'
  g.beginPath()
  g.arc(71, 56, 4.2, 0, Math.PI * 2)
  g.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function createInnerCapTexture() {
  const S = 512
  const cColor = document.createElement('canvas')
  const cAlpha = document.createElement('canvas')
  cColor.width = cAlpha.width = S
  cColor.height = cAlpha.height = S
  const gC = cColor.getContext('2d')!
  const gA = cAlpha.getContext('2d')!

  gC.fillStyle = '#b8b8b8'
  gC.fillRect(0, 0, S, S)
  gA.fillStyle = '#000000'
  gA.fillRect(0, 0, S, S)

  const rand = createRng(202604)
  const aImg = gA.createImageData(S, S)
  const aData = aImg.data
  for (let j = 0; j < S; j++) {
    const v = j / (S - 1)
    const phi = 0.004 + v * (Math.PI - 0.008)
    const sinP = Math.sin(phi)
    for (let i = 0; i < S; i++) {
      const u = i / (S - 1)
      const theta = (u - 0.5) * Math.PI * 2
      const dir = new THREE.Vector3(sinP * Math.sin(theta), Math.cos(phi), sinP * Math.cos(theta))
      const m = hairlineMask(dir)
      const val = Math.round(clamp(m, 0, 1) * 255)
      const idx = (j * S + i) * 4
      aData[idx] = val
      aData[idx + 1] = val
      aData[idx + 2] = val
      aData[idx + 3] = 255
    }
  }
  gA.putImageData(aImg, 0, 0)

  for (let i = 0; i < 2600; i++) {
    const x = rand() * S
    const y = rand() * S * 0.72
    const lum = Math.round(130 + rand() * 80)
    gC.strokeStyle = `rgba(${lum},${lum},${lum},0.42)`
    gC.lineWidth = 0.8 + rand() * 1.4
    gC.beginPath()
    gC.moveTo(x, y)
    gC.lineTo(x + (rand() - 0.5) * 4, y + 6 + rand() * 14)
    gC.stroke()
  }

  const map = new THREE.CanvasTexture(cColor)
  map.colorSpace = THREE.SRGBColorSpace
  const alphaMap = new THREE.CanvasTexture(cAlpha)
  return { map, alphaMap }
}

function generateHairAtlas(maxAniso: number) {
  const S = 1024
  const STRIP_W = S / 4

  const alphaCanvas = document.createElement('canvas')
  const dataCanvas = document.createElement('canvas')
  alphaCanvas.width = dataCanvas.width = S
  alphaCanvas.height = dataCanvas.height = S

  const aCtx = alphaCanvas.getContext('2d')!
  const dCtx = dataCanvas.getContext('2d')!

  aCtx.clearRect(0, 0, S, S)
  dCtx.fillStyle = 'rgb(128,128,90)'
  dCtx.fillRect(0, 0, S, S)

  const rand = createRng(882244)

  const strips = [
    { idx: 0, count: 220, wMin: 1.0, wMax: 2.4, core: 0.84, minLen: 0.72, stray: 0.04 },
    { idx: 1, count: 220, wMin: 0.9, wMax: 2.1, core: 0.74, minLen: 0.64, stray: 0.08 },
    { idx: 2, count: 220, wMin: 0.7, wMax: 1.7, core: 0.6, minLen: 0.56, stray: 0.14 },
    { idx: 3, count: 140, wMin: 0.7, wMax: 1.3, core: 0.48, minLen: 0.52, stray: 0.24 },
  ]

  strips.forEach((st) => {
    const ox = st.idx * STRIP_W
    const pad = STRIP_W * (1 - st.core) * 0.5
    const usable = STRIP_W * st.core

    for (let i = 0; i < st.count; i++) {
      const u = rand()
      const isStray = rand() < st.stray
      const x0 = ox + pad + u * usable
      const spread = isStray ? 46 : 22
      const x3 = clamp(
        lerp(x0, ox + STRIP_W * 0.5, 0.34) + (rand() - 0.5) * spread,
        ox + 4,
        ox + STRIP_W - 4
      )
      const x1 = lerp(x0, x3, 0.33) + (rand() - 0.5) * (isStray ? 30 : 12)
      const x2 = lerp(x0, x3, 0.68) + (rand() - 0.5) * (isStray ? 34 : 16)

      const len = lerp(st.minLen, 0.99, rand())
      const y0 = S
      const y3 = S * (1 - len)
      const y1 = lerp(y0, y3, 0.33)
      const y2 = lerp(y0, y3, 0.67)

      const wBase = lerp(st.wMin, st.wMax, rand())
      const depthVal = rand()
      const shiftG = Math.round(76 + rand() * 102)
      const hVal = Math.round(90 + depthVal * 145)
      const aoVal = Math.round(70 + depthVal * 185)
      const edgeMask = Math.sin(u * Math.PI)
      const peakAlpha = clamp((0.46 + rand() * 0.54) * (0.35 + edgeMask * 0.8), 0.18, 1.0)

      let px = x0
      let py = y0
      const steps = 16
      for (let k = 1; k <= steps; k++) {
        const t = k / steps
        const mt = 1 - t
        const nx = mt * mt * mt * x0 + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3
        const ny = mt * mt * mt * y0 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3

        const wNow = wBase * (1 - 0.76 * Math.pow(t, 1.35))
        const rootFade = smoothstep(0.0, 0.14, t)
        const tipFade = 1 - smoothstep(0.68, 1.0, t)
        const a = peakAlpha * rootFade * tipFade

        aCtx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`
        aCtx.lineWidth = wNow
        aCtx.lineCap = 'round'
        aCtx.beginPath()
        aCtx.moveTo(px, py)
        aCtx.lineTo(nx, ny)
        aCtx.stroke()

        dCtx.strokeStyle = `rgba(${hVal},${shiftG},${aoVal},${Math.min(1, a * 1.1).toFixed(3)})`
        dCtx.lineWidth = wNow
        dCtx.lineCap = 'round'
        dCtx.beginPath()
        dCtx.moveTo(px, py)
        dCtx.lineTo(nx, ny)
        dCtx.stroke()

        px = nx
        py = ny
      }
    }
  })

  const alphaMap = new THREE.CanvasTexture(alphaCanvas)
  const dataMap = new THREE.CanvasTexture(dataCanvas)
  ;[alphaMap, dataMap].forEach((t) => {
    t.flipY = true
    t.anisotropy = maxAniso
    t.generateMipmaps = true
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.magFilter = THREE.LinearFilter
    t.colorSpace = THREE.NoColorSpace
    t.needsUpdate = true
  })

  return { alphaMap, dataMap }
}

const HAIR_VERT = /* glsl */ `
  attribute vec2 aStrandUv;
  attribute vec3 aMacroNormal;
  attribute vec3 aTangent;
  attribute float aRootToTip;
  attribute float aLayerFactor;
  attribute float aRand;

  varying vec2 vStrandUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldTangent;
  varying float vRootToTip;
  varying float vLayerFactor;
  varying float vRand;

  void main() {
    vStrandUv = aStrandUv;
    vRootToTip = aRootToTip;
    vLayerFactor = aLayerFactor;
    vRand = aRand;

    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * aMacroNormal);
    vWorldTangent = normalize(mat3(modelMatrix) * aTangent);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const HAIR_FRAG = /* glsl */ `
  uniform sampler2D uAlphaMap;
  uniform sampler2D uDataMap;

  uniform vec3 uHairColor;
  uniform vec3 uKeyDir;
  uniform vec3 uFillDir;
  uniform vec3 uRimDir;

  uniform float uSpecScale;
  uniform float uAlphaTest;
  uniform float uIsFringePass;

  varying vec2 vStrandUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldTangent;
  varying float vRootToTip;
  varying float vLayerFactor;
  varying float vRand;

  float kajiyaSpec(vec3 T, vec3 H, float power) {
    float dotTH = dot(T, H);
    float sinTH = sqrt(max(0.0, 1.0 - dotTH * dotTH));
    float atten = smoothstep(-1.0, 0.0, dotTH);
    return atten * pow(sinTH, power);
  }

  void main() {
    float texAlpha = texture2D(uAlphaMap, vStrandUv).a;
    vec3 dataTex = texture2D(uDataMap, vStrandUv).rgb;

    if (uIsFringePass < 0.5) {
      if (texAlpha < uAlphaTest) discard;
    } else {
      if (texAlpha < 0.02 || texAlpha >= uAlphaTest) discard;
    }

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 N = normalize(vWorldNormal);
    vec3 T = normalize(vWorldTangent);

    float wrapKey = clamp((dot(N, uKeyDir) + 0.65) / 1.65, 0.0, 1.0);
    float wrapFill = clamp((dot(N, uFillDir) + 0.65) / 1.65, 0.0, 1.0);

    float t = vRootToTip;
    float layerAO = mix(0.42, 1.0, vLayerFactor) * mix(0.48, 1.0, smoothstep(0.0, 0.45, t));
    float strandAO = mix(0.68, 1.0, dataTex.b);
    float varMelanin = 0.88 + vRand * 0.24;

    vec3 rootTint = uHairColor * 0.68;
    vec3 tipTint = mix(uHairColor, vec3(0.92, 0.78, 0.66), 0.14);
    vec3 albedo = mix(rootTint, tipTint, smoothstep(0.0, 0.85, t)) * varMelanin;

    vec3 diffuse = albedo * (wrapKey * 0.88 + wrapFill * 0.44 + 0.16) * layerAO * strandAO;

    float shift = (dataTex.g - 0.5) * 0.22 + (vRand - 0.5) * 0.12;
    vec3 tR = normalize(T + N * (-0.07 + shift));
    vec3 tTRT = normalize(T + N * (0.11 + shift * 1.25));

    vec3 Hkey = normalize(uKeyDir + V);
    float lobeMask = mix(0.32, 1.0, vLayerFactor) * smoothstep(0.10, 0.50, t);

    float sR = kajiyaSpec(tR, Hkey, 72.0);
    vec3 lobeR = vec3(0.96, 0.91, 0.86) * sR * 0.19 * uSpecScale * lobeMask * (0.4 + 0.6 * wrapKey);

    float sTRT = kajiyaSpec(tTRT, Hkey, 26.0);
    vec3 trtCol = mix(uHairColor, vec3(0.92, 0.72, 0.54), 0.35);
    vec3 lobeTRT = trtCol * sTRT * 0.28 * uSpecScale * lobeMask * strandAO;

    float rimFresnel = pow(1.0 - abs(dot(N, V)), 3.0);
    float rimLightFactor = clamp(dot(V, -uRimDir) * 0.5 + 0.5, 0.0, 1.0);
    vec3 translucency = mix(uHairColor, vec3(0.86, 0.64, 0.46), 0.42)
                      * rimFresnel * (0.45 + 0.55 * rimLightFactor)
                      * smoothstep(0.35, 1.0, t) * 0.26;

    vec3 finalRgb = diffuse + lobeR + lobeTRT + translucency;
    float outAlpha = uIsFringePass < 0.5
      ? 1.0
      : smoothstep(0.02, 0.48, texAlpha) * 0.88;

    gl_FragColor = vec4(finalRgb, outAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function sampleHairlinePoints(count: number, seed: number) {
  const rand = createRng(seed)
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))
  const pts: THREE.Vector3[] = []
  let i = 0
  while (pts.length < count && i < count * 5) {
    const idx = i++
    const y = 1 - (idx / (count * 3.1)) * 1.65
    if (y < -0.46) break
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const angle = idx * goldenAngle + (rand() - 0.5) * 0.14
    const dir = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r).normalize()
    const mask = hairlineMask(dir)
    if (mask > 0.08 && rand() < mask * 0.96 + 0.08) {
      pts.push(dir)
    }
  }
  return pts
}

function evalStyleFlow(dir: THREE.Vector3, styleId: AtelierStyleId) {
  const x = dir.x
  const y = dir.y
  const z = dir.z
  const az = Math.atan2(x, z)

  let whorl = new THREE.Vector3(0.0, 0.91, -0.34).normalize()
  if (styleId === 'side-part') whorl = new THREE.Vector3(-0.26, 0.9, -0.28).normalize()
  if (styleId === 'korean-layer') whorl = new THREE.Vector3(-0.08, 0.92, -0.3).normalize()

  const n = dir.clone().normalize()
  const radial = n.clone().sub(whorl).normalize()
  const tangent = radial.addScaledVector(n, -radial.dot(n))
  if (tangent.lengthSq() < 1e-4) tangent.set(0, 0, 1)
  tangent.normalize()

  const grav = new THREE.Vector3(0, -1, 0)
  const gravWeight = smoothstep(0.62, -0.15, y)

  if (styleId === 'textured-crop') {
    if (z > 0.1) tangent.add(new THREE.Vector3(0, -0.15, 0.85))
    tangent.lerp(grav, gravWeight * 0.58)
  } else if (styleId === 'korean-layer') {
    const side = x < -0.05 ? -1 : 1
    if (z > 0.0 && y > 0.15) {
      tangent.add(new THREE.Vector3(side * 0.85, -0.35, 0.42))
    }
    tangent.lerp(grav, gravWeight * 0.72)
  } else if (styleId === 'side-part') {
    const side = x < -0.22 ? -1 : 1
    if (z > 0.02 && y > 0.12) {
      tangent.add(new THREE.Vector3(side * 0.95, -0.22, 0.35))
    }
    tangent.lerp(grav, gravWeight * 0.65)
  } else {
    if (Math.abs(az) > 0.75 && y < 0.25) {
      tangent.add(new THREE.Vector3(Math.sign(x) * 0.28, -0.65, -0.15))
    }
    tangent.lerp(grav, gravWeight * 0.84)
  }

  tangent.addScaledVector(n, -tangent.dot(n))
  if (tangent.lengthSq() < 1e-4) tangent.set(0, -1, 0)
  return tangent.normalize()
}

export function buildHairstyleGeometry(
  styleId: AtelierStyleId,
  lengthScale = 1.0,
  volumeScale = 1.0
) {
  const rand = createRng(styleId.charCodeAt(0) * 997 + styleId.length * 41)
  const countMap: Record<AtelierStyleId, number> = {
    'textured-crop': 1220,
    'korean-layer': 1280,
    'side-part': 1220,
    'wolf-cut': 1340,
  }
  const totalCards = countMap[styleId] || 1240
  const rootDirs = sampleHairlinePoints(totalCards, styleId.length * 1009 + 77)

  const segY = 12
  const segX = 2
  const vertsPerCard = (segY + 1) * (segX + 1)
  const trisPerCard = segY * segX * 2

  const positions = new Float32Array(rootDirs.length * vertsPerCard * 3)
  const macroNormals = new Float32Array(rootDirs.length * vertsPerCard * 3)
  const tangents = new Float32Array(rootDirs.length * vertsPerCard * 3)
  const strandUvs = new Float32Array(rootDirs.length * vertsPerCard * 2)
  const rootToTip = new Float32Array(rootDirs.length * vertsPerCard)
  const layerFactors = new Float32Array(rootDirs.length * vertsPerCard)
  const randSeeds = new Float32Array(rootDirs.length * vertsPerCard)
  const indices = new Uint32Array(rootDirs.length * trisPerCard * 3)

  let vIdx = 0
  let iIdx = 0

  for (let c = 0; c < rootDirs.length; c++) {
    const rootDir = rootDirs[c]
    const layerRoll = rand()
    const shell = layerRoll < 0.45 ? 0 : layerRoll < 0.82 ? 1 : 2
    const layerFactor = shell === 0 ? 0.12 : shell === 1 ? 0.56 : 0.98
    const stripIndex = shell === 0 ? 0 : shell === 1 ? 1 : rand() < 0.55 ? 2 : 3
    const uMin = stripIndex * 0.25
    const cardRand = rand()

    const isBack = rootDir.z < -0.25
    const isFront = rootDir.z > 0.35
    let len = 0.11 + rand() * 0.04
    if (styleId === 'textured-crop') {
      len = isFront ? 0.095 + rand() * 0.045 : 0.1 + rand() * 0.04
    } else if (styleId === 'korean-layer') {
      len = isFront ? 0.13 + rand() * 0.05 : isBack ? 0.125 + rand() * 0.045 : 0.12 + rand() * 0.04
    } else if (styleId === 'side-part') {
      len = isFront ? 0.125 + rand() * 0.045 : 0.105 + rand() * 0.035
    } else {
      len = isBack ? 0.175 + rand() * 0.065 : isFront ? 0.13 + rand() * 0.05 : 0.15 + rand() * 0.055
    }
    len *= lengthScale * (shell === 2 ? 1.06 : 1.0)

    const baseWidth = (shell === 0 ? 0.034 : shell === 1 ? 0.025 : 0.017) * (0.85 + rand() * 0.3)
    const shellLift = (shell === 0 ? 0.005 : shell === 1 ? 0.012 : 0.021) * volumeScale

    const spine: THREE.Vector3[] = []
    const spineTangents: THREE.Vector3[] = []
    const stepLen = len / segY
    let curPos = getHeadPointFromDir(rootDir, 0.002 + shellLift * 0.25, false)

    for (let sy = 0; sy <= segY; sy++) {
      const t = sy / segY
      const curDir = curPos.clone().normalize()
      const flow = evalStyleFlow(curDir, styleId)
      spine.push(curPos.clone())
      spineTangents.push(flow)

      if (sy < segY) {
        const nextPos = curPos.clone().addScaledVector(flow, stepLen)
        const liftNow = shellLift * Math.sin(t * Math.PI * 0.85) + 0.004 * volumeScale * (1 - t)
        nextPos.y -= stepLen * t * 0.32

        const nextDir = nextPos.clone().normalize()
        const minR = evalHeadRadius(nextDir, false) + 0.0038 + liftNow
        if (nextPos.length() < minR) {
          nextPos.copy(nextDir).multiplyScalar(minR)
        }
        curPos = nextPos
      }
    }

    const baseVertex = vIdx

    for (let sy = 0; sy <= segY; sy++) {
      const t = sy / segY
      const p = spine[sy]
      const T = spineTangents[sy]
      const macroN = p.clone().sub(HEAD_CENTER).normalize()
      const side = new THREE.Vector3().crossVectors(T, macroN).normalize()
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0)
      const cardN = new THREE.Vector3().crossVectors(side, T).normalize()

      const wNow = baseWidth * (0.45 + 0.55 * Math.sin(Math.PI * clamp(t * 0.85, 0, 1))) * (1.0 - Math.pow(t, 2.2))
      const wHalf = wNow * 0.5

      for (let sx = 0; sx <= segX; sx++) {
        const uFrac = sx / segX
        const across = (uFrac - 0.5) * 2
        const camberLift = (1 - Math.abs(across)) * wNow * 0.16

        const vx = p.x + side.x * (across * wHalf) + cardN.x * camberLift
        const vy = p.y + side.y * (across * wHalf) + cardN.y * camberLift
        const vz = p.z + side.z * (across * wHalf) + cardN.z * camberLift

        const bnX = macroN.x * 0.72 + cardN.x * 0.28
        const bnY = macroN.y * 0.72 + cardN.y * 0.28
        const bnZ = macroN.z * 0.72 + cardN.z * 0.28
        const bnInv = 1 / Math.hypot(bnX, bnY, bnZ)

        const i3 = vIdx * 3
        positions[i3] = vx
        positions[i3 + 1] = vy
        positions[i3 + 2] = vz

        macroNormals[i3] = bnX * bnInv
        macroNormals[i3 + 1] = bnY * bnInv
        macroNormals[i3 + 2] = bnZ * bnInv

        tangents[i3] = T.x
        tangents[i3 + 1] = T.y
        tangents[i3 + 2] = T.z

        const i2 = vIdx * 2
        strandUvs[i2] = uMin + uFrac * 0.25
        strandUvs[i2 + 1] = t

        rootToTip[vIdx] = t
        layerFactors[vIdx] = layerFactor
        randSeeds[vIdx] = cardRand
        vIdx++
      }
    }

    const rowStride = segX + 1
    for (let sy = 0; sy < segY; sy++) {
      for (let sx = 0; sx < segX; sx++) {
        const a = baseVertex + sy * rowStride + sx
        const b = a + 1
        const cNode = a + rowStride
        const d = cNode + 1
        indices[iIdx++] = a
        indices[iIdx++] = cNode
        indices[iIdx++] = b
        indices[iIdx++] = b
        indices[iIdx++] = cNode
        indices[iIdx++] = d
      }
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('aMacroNormal', new THREE.BufferAttribute(macroNormals, 3))
  geo.setAttribute('aTangent', new THREE.BufferAttribute(tangents, 3))
  geo.setAttribute('aStrandUv', new THREE.BufferAttribute(strandUvs, 2))
  geo.setAttribute('aRootToTip', new THREE.BufferAttribute(rootToTip, 1))
  geo.setAttribute('aLayerFactor', new THREE.BufferAttribute(layerFactors, 1))
  geo.setAttribute('aRand', new THREE.BufferAttribute(randSeeds, 1))
  geo.setIndex(new THREE.BufferAttribute(indices, 1))
  return { geo, count: rootDirs.length, tris: Math.round(indices.length / 3) }
}

export interface AtelierSceneRig {
  headRoot: THREE.Group
  bustGroup: THREE.Group
  hairGroup: THREE.Group
  glbGroup: THREE.Group
  keyLight: THREE.DirectionalLight
  hairCoreMat: THREE.ShaderMaterial
  hairFringeMat: THREE.ShaderMaterial
  innerCapMesh: THREE.Mesh
  headOccluder: THREE.Mesh
  setHairUniform: (key: string, val: THREE.Color | THREE.Vector3 | number) => void
  applyHairColor: (hex: string) => void
  rebuildHair: (styleId: AtelierStyleId, lengthScale: number, volumeScale: number) => { count: number; tris: number }
  setDebugView: (view: AtelierDebugView) => void
  dispose: () => void
}

export function createAtelierSceneRig(scene: THREE.Scene, maxAniso: number): AtelierSceneRig {
  // Soft balanced 3-point studio daylight rig
  const hemiLight = new THREE.HemisphereLight(0xf7faff, 0xd8cabd, 0.92)
  scene.add(hemiLight)

  const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.32)
  keyLight.position.set(0.62, 0.68, 0.72)
  scene.add(keyLight)

  const fillLight = new THREE.DirectionalLight(0xdce8fa, 0.72)
  fillLight.position.set(-0.72, 0.18, 0.56)
  scene.add(fillLight)

  const rimLight = new THREE.DirectionalLight(0xfff2e0, 0.92)
  rimLight.position.set(-0.52, 0.42, -0.78)
  scene.add(rimLight)

  const headRoot = new THREE.Group()
  scene.add(headRoot)

  const bustGroup = new THREE.Group()
  headRoot.add(bustGroup)

  const hairGroup = new THREE.Group()
  headRoot.add(hairGroup)

  const glbGroup = new THREE.Group()
  glbGroup.visible = false
  headRoot.add(glbGroup)

  // Skin + Bust
  const skinTex = createSkinTextures()
  const skinMat = new THREE.MeshPhysicalMaterial({
    map: skinTex.map,
    roughnessMap: skinTex.roughnessMap,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.18,
    sheenColor: new THREE.Color('#ffd6c2'),
    sheenRoughness: 0.75,
  })

  const headMesh = new THREE.Mesh(buildHeadMesh(64, 48, 0, true), skinMat)
  bustGroup.add(headMesh)

  const earGeo = new THREE.SphereGeometry(0.022, 18, 14)
  earGeo.scale(0.42, 1.35, 0.78)
  const earL = new THREE.Mesh(earGeo, skinMat)
  earL.position.set(-0.102, -0.008, -0.012)
  earL.rotation.z = -0.14
  const earR = earL.clone()
  earR.position.x = 0.102
  earR.rotation.z = 0.14
  bustGroup.add(earL, earR)

  const neckGeo = new THREE.CylinderGeometry(0.047, 0.055, 0.115, 32)
  const neckMesh = new THREE.Mesh(neckGeo, skinMat)
  neckMesh.position.set(0, -0.165, -0.016)
  bustGroup.add(neckMesh)

  const torsoGeo = new THREE.SphereGeometry(0.145, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.54)
  torsoGeo.scale(1.18, 0.44, 0.62)
  const torsoMat = new THREE.MeshStandardMaterial({
    color: 0x2f343d,
    roughness: 0.92,
    metalness: 0.0,
  })
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat)
  torsoMesh.position.set(0, -0.25, -0.016)
  bustGroup.add(torsoMesh)

  const irisTex = createIrisTexture()
  const eyeGeo = new THREE.SphereGeometry(0.0125, 18, 14)
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: irisTex,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  })
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
  eyeL.position.set(-0.032, 0.012, 0.111)
  eyeL.rotation.y = -Math.PI * 0.5
  const eyeR = eyeL.clone()
  eyeR.position.x = 0.032
  bustGroup.add(eyeL, eyeR)

  const browMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1c1715'),
    roughness: 0.85,
    metalness: 0.0,
  })
  const buildBrow = (side: number) => {
    const grp = new THREE.Group()
    for (let i = 0; i < 11; i++) {
      const t = i / 10
      const bx = side * lerp(0.016, 0.049, t)
      const by = 0.034 + Math.sin(t * Math.PI) * 0.004 - t * 0.002
      const bz = 0.118 - t * t * 0.011
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.0042, 0.004), browMat)
      m.position.set(bx, by, bz)
      m.rotation.z = side * (0.14 - t * 0.32)
      grp.add(m)
    }
    return grp
  }
  bustGroup.add(buildBrow(-1), buildBrow(1))

  // Head Occluder
  const occInvisibleMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true })
  const occDebugMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    wireframe: true,
    transparent: true,
    opacity: 0.45,
    depthWrite: true,
  })
  const headOccluder = new THREE.Mesh(buildHeadMesh(48, 36, -0.001, false), occInvisibleMat)
  headRoot.add(headOccluder)

  // Inner Cranial Hair Cap
  const capTex = createInnerCapTexture()
  const innerCapMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#141110'),
    map: capTex.map,
    alphaMap: capTex.alphaMap,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.94,
    metalness: 0.0,
    depthWrite: true,
  })
  const innerCapMesh = new THREE.Mesh(buildHeadMesh(64, 48, 0.0028, false), innerCapMat)
  innerCapMesh.renderOrder = 0
  hairGroup.add(innerCapMesh)

  // Hair Strand Atlas & Two-Pass Dual-Lobe Shader
  const hairAtlas = generateHairAtlas(maxAniso)
  const baseUniforms = {
    uAlphaMap: { value: hairAtlas.alphaMap },
    uDataMap: { value: hairAtlas.dataMap },
    uHairColor: { value: new THREE.Color('#191513') },
    uKeyDir: { value: keyLight.position.clone().normalize() },
    uFillDir: { value: fillLight.position.clone().normalize() },
    uRimDir: { value: rimLight.position.clone().normalize() },
    uSpecScale: { value: 1.0 },
  }

  const hairCoreMat = new THREE.ShaderMaterial({
    vertexShader: HAIR_VERT,
    fragmentShader: HAIR_FRAG,
    uniforms: THREE.UniformsUtils.merge([
      baseUniforms,
      { uAlphaTest: { value: 0.48 }, uIsFringePass: { value: 0.0 } },
    ]),
    side: THREE.DoubleSide,
    transparent: false,
    depthWrite: true,
  })

  const hairFringeMat = new THREE.ShaderMaterial({
    vertexShader: HAIR_VERT,
    fragmentShader: HAIR_FRAG,
    uniforms: THREE.UniformsUtils.merge([
      baseUniforms,
      { uAlphaTest: { value: 0.48 }, uIsFringePass: { value: 1.0 } },
    ]),
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  })

  let hairCoreMesh: THREE.Mesh | null = null
  let hairFringeMesh: THREE.Mesh | null = null

  const setHairUniform = (key: string, val: THREE.Color | THREE.Vector3 | number) => {
    ;[hairCoreMat, hairFringeMat].forEach((m) => {
      if (!m.uniforms[key]) return
      if (typeof val === 'number') {
        m.uniforms[key].value = val
      } else {
        m.uniforms[key].value.copy(val)
      }
    })
  }

  const applyHairColor = (hex: string) => {
    const col = new THREE.Color(hex)
    setHairUniform('uHairColor', col)
    innerCapMat.color.copy(col).multiplyScalar(0.76)
    browMat.color.copy(col).multiplyScalar(0.84)
  }

  const rebuildHair = (styleId: AtelierStyleId, lengthScale: number, volumeScale: number) => {
    if (hairCoreMesh) {
      hairCoreMesh.geometry.dispose()
      hairGroup.remove(hairCoreMesh)
    }
    if (hairFringeMesh) {
      hairGroup.remove(hairFringeMesh)
    }

    const { geo, count, tris } = buildHairstyleGeometry(styleId, lengthScale, volumeScale)
    hairCoreMesh = new THREE.Mesh(geo, hairCoreMat)
    hairCoreMesh.renderOrder = 1
    hairFringeMesh = new THREE.Mesh(geo, hairFringeMat)
    hairFringeMesh.renderOrder = 2

    hairGroup.add(hairCoreMesh, hairFringeMesh)
    return { count, tris }
  }

  const setDebugView = (view: AtelierDebugView) => {
    const isWire = view === 'wireframe'
    hairCoreMat.wireframe = isWire
    hairFringeMat.wireframe = isWire

    if (hairCoreMesh && hairFringeMesh) {
      hairCoreMesh.visible = view !== 'cap' && view !== 'occluder'
      hairFringeMesh.visible = view !== 'cap' && view !== 'occluder'
    }
    innerCapMesh.visible = view !== 'occluder'
    headOccluder.material = view === 'occluder' ? occDebugMat : occInvisibleMat
  }

  const dispose = () => {
    if (hairCoreMesh) hairCoreMesh.geometry.dispose()
    headMesh.geometry.dispose()
    earGeo.dispose()
    neckGeo.dispose()
    torsoGeo.dispose()
    eyeGeo.dispose()
    headOccluder.geometry.dispose()
    innerCapMesh.geometry.dispose()

    skinTex.map.dispose()
    skinTex.roughnessMap.dispose()
    irisTex.dispose()
    capTex.map.dispose()
    capTex.alphaMap.dispose()
    hairAtlas.alphaMap.dispose()
    hairAtlas.dataMap.dispose()

    skinMat.dispose()
    torsoMat.dispose()
    eyeMat.dispose()
    browMat.dispose()
    occInvisibleMat.dispose()
    occDebugMat.dispose()
    innerCapMat.dispose()
    hairCoreMat.dispose()
    hairFringeMat.dispose()
  }

  return {
    headRoot,
    bustGroup,
    hairGroup,
    glbGroup,
    keyLight,
    hairCoreMat,
    hairFringeMat,
    innerCapMesh,
    headOccluder,
    setHairUniform,
    applyHairColor,
    rebuildHair,
    setDebugView,
    dispose,
  }
}

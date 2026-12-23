import * as THREE from 'three'
import type { SidePartConfig, TryOnAdjustments } from '@/types'

export interface SidePartHairTextures {
  colorMap: THREE.CanvasTexture
  alphaMap: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
}

/**
 * Deterministic PRNG so hair strand placement is consistent and flicker-free.
 */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Generate high-resolution procedural hair fiber textures (color, alpha, bump, roughness)
 * for realistic strand-level definition and anisotropic specular highlights.
 */
export function createHairStrandTextures(
  baseHex: string,
  colorIntensity: number
): SidePartHairTextures {
  const size = 512
  const rng = mulberry32(4219)

  const baseColor = new THREE.Color(baseHex)
  const naturalDark = new THREE.Color('#1a1412')
  const effectiveColor = naturalDark.clone().lerp(baseColor, Math.max(0.18, colorIntensity))

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const cCtx = colorCanvas.getContext('2d')!

  const alphaCanvas = document.createElement('canvas')
  alphaCanvas.width = size
  alphaCanvas.height = size
  const aCtx = alphaCanvas.getContext('2d')!

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')!

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')!

  const rootColor = effectiveColor.clone().multiplyScalar(0.5)
  const tipColor = effectiveColor.clone().offsetHSL(0.01, -0.03, 0.06)
  const baseGrad = cCtx.createLinearGradient(0, 0, 0, size)
  baseGrad.addColorStop(0, `#${rootColor.getHexString()}`)
  baseGrad.addColorStop(0.22, `#${effectiveColor.getHexString()}`)
  baseGrad.addColorStop(0.85, `#${effectiveColor.getHexString()}`)
  baseGrad.addColorStop(1, `#${tipColor.getHexString()}`)
  cCtx.fillStyle = baseGrad
  cCtx.fillRect(0, 0, size, size)

  aCtx.fillStyle = '#000000'
  aCtx.fillRect(0, 0, size, size)

  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)

  rCtx.fillStyle = '#6e6e6e'
  rCtx.fillRect(0, 0, size, size)

  // Draw 480 individual fine hair fibers vertically
  const strandCount = 480
  for (let i = 0; i < strandCount; i++) {
    const x = rng() * size
    const width = 0.9 + rng() * 2.2
    const waveAmp = (rng() - 0.5) * 4.0
    const waveFreq = 1 + rng() * 2.2
    const startY = rng() * 10
    const endY = size - rng() * 52

    const lOffset = (rng() - 0.45) * 0.13
    const sOffset = (rng() - 0.5) * 0.07
    const strandCol = effectiveColor.clone().offsetHSL(0, sOffset, lOffset)
    const strandRoot = strandCol.clone().multiplyScalar(0.45)
    const strandTip = strandCol.clone().offsetHSL(0, 0, 0.07)

    const sg = cCtx.createLinearGradient(0, startY, 0, endY)
    sg.addColorStop(0, `#${strandRoot.getHexString()}`)
    sg.addColorStop(0.18, `#${strandCol.getHexString()}`)
    sg.addColorStop(1, `#${strandTip.getHexString()}`)

    cCtx.strokeStyle = sg
    cCtx.lineWidth = width
    cCtx.beginPath()
    cCtx.moveTo(x, startY)
    for (let y = startY; y <= endY; y += 24) {
      const t = (y - startY) / Math.max(1, endY - startY)
      cCtx.lineTo(x + Math.sin(t * Math.PI * waveFreq) * waveAmp, y)
    }
    cCtx.stroke()

    const edgeFade = Math.min(1, 1 - Math.abs(x / size - 0.5) * 1.25)
    const alphaPeak = Math.max(0.35, Math.min(1, 0.78 + rng() * 0.22) * (0.5 + 0.5 * edgeFade))
    const ag = aCtx.createLinearGradient(0, startY, 0, endY)
    ag.addColorStop(0, `rgba(255,255,255,${alphaPeak * 0.55})`)
    ag.addColorStop(0.10, `rgba(255,255,255,${alphaPeak})`)
    ag.addColorStop(0.78, `rgba(255,255,255,${alphaPeak * 0.92})`)
    ag.addColorStop(1, 'rgba(255,255,255,0)')

    aCtx.strokeStyle = ag
    aCtx.lineWidth = width * 1.25
    aCtx.beginPath()
    aCtx.moveTo(x, startY)
    for (let y = startY; y <= endY; y += 24) {
      const t = (y - startY) / Math.max(1, endY - startY)
      aCtx.lineTo(x + Math.sin(t * Math.PI * waveFreq) * waveAmp, y)
    }
    aCtx.stroke()

    const bumpVal = Math.floor(110 + rng() * 135)
    bCtx.strokeStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`
    bCtx.lineWidth = width * 0.9
    bCtx.beginPath()
    bCtx.moveTo(x, startY)
    for (let y = startY; y <= endY; y += 32) {
      const t = (y - startY) / Math.max(1, endY - startY)
      bCtx.lineTo(x + Math.sin(t * Math.PI * waveFreq) * waveAmp, y)
    }
    bCtx.stroke()

    const roughVal = Math.floor(85 + rng() * 90)
    rCtx.strokeStyle = `rgb(${roughVal},${roughVal},${roughVal})`
    rCtx.lineWidth = width
    rCtx.beginPath()
    rCtx.moveTo(x, startY)
    rCtx.lineTo(x + waveAmp, endY)
    rCtx.stroke()
  }

  const makeTex = (canvas: HTMLCanvasElement, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = THREE.ClampToEdgeWrapping
    tex.wrapT = THREE.ClampToEdgeWrapping
    tex.anisotropy = 8
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true
    return tex
  }

  return {
    colorMap: makeTex(colorCanvas, true),
    alphaMap: makeTex(alphaCanvas, false),
    bumpMap: makeTex(bumpCanvas, false),
    roughnessMap: makeTex(roughCanvas, false),
  }
}

interface StrandSpec {
  points: THREE.Vector3[]
  widthStart: number
  widthEnd: number
  rootAO: number
}

const HEAD_CENTER = new THREE.Vector3(0, -0.32, -0.14)
const HEAD_RX = 0.76
const HEAD_RY = 1.02
const HEAD_RZ = 0.90

/**
 * Push a 3D point outward from the head ellipsoid center to at least `minScale`
 * so hair strands always drape cleanly outside the skull & forehead.
 */
function projectOutsideSkull(pt: THREE.Vector3, minScale = 1.04): THREE.Vector3 {
  const dx = (pt.x - HEAD_CENTER.x) / HEAD_RX
  const dy = (pt.y - HEAD_CENTER.y) / HEAD_RY
  const dz = (pt.z - HEAD_CENTER.z) / HEAD_RZ
  const r = Math.sqrt(dx * dx + dy * dy + dz * dz)
  if (r < minScale && r > 1e-5) {
    const f = minScale / r
    return new THREE.Vector3(
      HEAD_CENTER.x + dx * f * HEAD_RX,
      HEAD_CENTER.y + dy * f * HEAD_RY,
      HEAD_CENTER.z + dz * f * HEAD_RZ
    )
  }
  return pt
}

/**
 * Compute exact point on upper skull surface at (x, z) plus radial lift.
 */
function skullSurfacePoint(x: number, z: number, lift = 0.02): THREE.Vector3 {
  const nx = THREE.MathUtils.clamp(x / HEAD_RX, -0.96, 0.96)
  const nz = THREE.MathUtils.clamp((z - HEAD_CENTER.z) / HEAD_RZ, -0.96, 0.96)
  const sum = nx * nx + nz * nz
  const factor = sum > 0.94 ? Math.sqrt(0.94 / sum) : 1
  const sx = nx * factor * HEAD_RX
  const sz = HEAD_CENTER.z + nz * factor * HEAD_RZ
  const ny = Math.sqrt(Math.max(0.02, 1 - (sx / HEAD_RX) ** 2 - ((sz - HEAD_CENTER.z) / HEAD_RZ) ** 2))
  const sy = HEAD_CENTER.y + ny * HEAD_RY

  const dir = new THREE.Vector3(
    sx / HEAD_RX,
    ny / HEAD_RY,
    (sz - HEAD_CENTER.z) / HEAD_RZ
  ).normalize()

  return new THREE.Vector3(sx, sy, sz).addScaledVector(dir, lift)
}

function buildMergedStrandsGeometry(strands: StrandSpec[], segmentsPerStrand = 14): THREE.BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const colors: number[] = []
  const indices: number[] = []

  let vertexOffset = 0
  const upVec = new THREE.Vector3(0, 1, 0)

  for (const strand of strands) {
    const curve = new THREE.CatmullRomCurve3(strand.points)
    const sampled = curve.getPoints(segmentsPerStrand)

    for (let i = 0; i <= segmentsPerStrand; i++) {
      const t = i / segmentsPerStrand
      const pt = sampled[i]
      const tangent = curve.getTangent(t).normalize()

      const radial = pt.clone().sub(HEAD_CENTER)
      if (radial.lengthSq() < 1e-5) radial.set(0, 1, 0)
      radial.normalize()

      let side = new THREE.Vector3().crossVectors(tangent, radial)
      if (side.lengthSq() < 1e-5) {
        side = new THREE.Vector3().crossVectors(tangent, upVec)
      }
      side.normalize()

      const norm = new THREE.Vector3().crossVectors(side, tangent).normalize()

      const halfWidth = THREE.MathUtils.lerp(strand.widthStart, strand.widthEnd, Math.pow(t, 0.85)) * 0.5
      const leftPt = pt.clone().addScaledVector(side, -halfWidth)
      const rightPt = pt.clone().addScaledVector(side, halfWidth)

      positions.push(leftPt.x, leftPt.y, leftPt.z, rightPt.x, rightPt.y, rightPt.z)
      normals.push(norm.x, norm.y, norm.z, norm.x, norm.y, norm.z)
      uvs.push(0, t, 1, t)

      const ao = THREE.MathUtils.lerp(strand.rootAO, 1.0, Math.min(1, t * 2.8))
      colors.push(ao, ao, ao, ao, ao, ao)
    }

    for (let i = 0; i < segmentsPerStrand; i++) {
      const a = vertexOffset + i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      indices.push(a, b, c, b, d, c)
    }

    vertexOffset += (segmentsPerStrand + 1) * 2
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  return geo
}

/**
 * Create a 3D cranial head occluder (and optional realistic 3D studio bust).
 */
export function createHeadOccluder(visibleBust = false): THREE.Group {
  const group = new THREE.Group()
  group.name = 'HeadOccluder'

  const headGeo = new THREE.SphereGeometry(1, 48, 40)
  headGeo.scale(HEAD_RX, HEAD_RY, HEAD_RZ)

  const headMat = visibleBust
    ? new THREE.MeshStandardMaterial({
        color: '#342c28',
        roughness: 0.62,
        metalness: 0.04,
      })
    : new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: true,
      })

  const headMesh = new THREE.Mesh(headGeo, headMat)
  headMesh.position.copy(HEAD_CENTER)
  headMesh.renderOrder = 0
  group.add(headMesh)

  if (visibleBust) {
    const neckGeo = new THREE.CylinderGeometry(0.35, 0.43, 0.75, 32)
    const neckMesh = new THREE.Mesh(neckGeo, headMat)
    neckMesh.position.set(0, -1.25, -0.22)
    group.add(neckMesh)

    const noseGeo = new THREE.CapsuleGeometry(0.075, 0.26, 8, 12)
    const noseMesh = new THREE.Mesh(noseGeo, headMat)
    noseMesh.position.set(0, -0.34, 0.74)
    noseMesh.rotation.x = -0.18
    group.add(noseMesh)
  }

  return group
}

/**
 * Generate a full-coverage 100% 3D Side Part hairstyle mesh group.
 */
export function buildSidePart3DHair(
  config: SidePartConfig,
  adjustments: TryOnAdjustments,
  colorHex: string
): {
  group: THREE.Group
  textures: SidePartHairTextures
  material: THREE.MeshPhysicalMaterial
  dispose: () => void
} {
  const group = new THREE.Group()
  group.name = 'SidePart3DHair'

  const textures = createHairStrandTextures(colorHex, adjustments.colorIntensity)
  const baseTint = new THREE.Color(colorHex)
  const sheenTint = baseTint.clone().offsetHSL(0.02, 0.1, 0.25)

  const material = new THREE.MeshPhysicalMaterial({
    map: textures.colorMap,
    alphaMap: textures.alphaMap,
    bumpMap: textures.bumpMap,
    bumpScale: 0.016,
    roughnessMap: textures.roughnessMap,
    roughness: THREE.MathUtils.lerp(0.54, 0.22, adjustments.shine),
    metalness: 0.04,
    anisotropy: 0.88,
    anisotropyRotation: Math.PI / 2,
    sheen: 0.45 + adjustments.shine * 0.55,
    sheenRoughness: 0.30,
    sheenColor: sheenTint,
    vertexColors: true,
    alphaTest: 0.12,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true,
  })

  const rng = mulberry32(8831)
  const sideSign = config.partSide === 'left' ? -1 : 1
  const ratioOffset =
    config.partRatio === '8/2' ? 0.34 : config.partRatio === '7/3' ? 0.24 : 0.13
  const partX = sideSign * ratioOffset

  const volumeLift = 0.07 + adjustments.volumeOffset * 0.18
  const waveAmp = 0.03 + config.waveAmount * 0.10
  const densityScale = THREE.MathUtils.clamp(config.strandDensity, 0.35, 1.0)

  const strands: StrandSpec[] = []
  const majorDir = -sideSign
  const minorDir = sideSign

  // ------------------------------------------------------------------
  // 1. MAJOR SIDE (70%): Distributed across the entire major scalp
  //    from partX out to temple, and hairline (z=+0.56) to crown-back (z=-0.78)
  // ------------------------------------------------------------------
  const majorCount = Math.floor(620 * densityScale)
  for (let i = 0; i < majorCount; i++) {
    const zNorm = rng()
    const xNorm = Math.pow(rng(), 1.15) // denser near parting line & top
    const zStart = THREE.MathUtils.lerp(0.54, -0.76, zNorm)
    const maxSpanX = 0.68 * Math.sqrt(Math.max(0.15, 1 - ((zStart + 0.14) / 0.92) ** 2))
    const xStart = partX + majorDir * xNorm * maxSpanX

    const layer = rng()
    const isNearPart = xNorm < 0.35
    const isFront = zStart > 0.08
    const lift = volumeLift * (isNearPart ? 1.05 : 0.6) * (0.65 + 0.55 * layer)

    const p0 = skullSurfacePoint(xStart, zStart, 0.02 + layer * 0.035)

    // Arch up from parting line, then sweep across forehead / temple
    const sweepX = isFront
      ? majorDir * (0.28 + (1 - xNorm) * 0.45 + rng() * 0.18)
      : majorDir * (0.25 + (1 - xNorm) * 0.38)
    const forwardZ = isFront ? 0.12 + rng() * 0.10 : -0.10 - rng() * 0.12

    const p1 = projectOutsideSkull(
      new THREE.Vector3(
        p0.x + sweepX * 0.25,
        p0.y + lift * (isNearPart ? 0.95 : 0.45),
        p0.z + forwardZ * 0.35
      ),
      1.06 + layer * 0.05
    )

    const p2 = projectOutsideSkull(
      new THREE.Vector3(
        p0.x + sweepX * 0.62,
        p0.y + lift * 0.35 - (isFront ? 0.14 : 0.22),
        p0.z + forwardZ * 0.78 + Math.sin(zNorm * 10) * waveAmp * 0.25
      ),
      1.06 + layer * 0.05
    )

    const drop = isFront ? 0.34 + rng() * 0.20 : 0.44 + rng() * 0.24 - config.fadeSides * 0.10
    const p3 = projectOutsideSkull(
      new THREE.Vector3(
        p0.x + sweepX * 0.92,
        p0.y - drop * 0.72,
        p0.z + forwardZ * 0.95 - 0.08
      ),
      1.05
    )
    const p4 = projectOutsideSkull(
      new THREE.Vector3(
        p0.x + sweepX,
        p0.y - drop,
        p0.z + forwardZ * 0.85 - 0.15
      ),
      1.04
    )

    strands.push({
      points: [p0, p1, p2, p3, p4],
      widthStart: 0.085 + (1 - layer) * 0.045,
      widthEnd: 0.025 + (1 - layer) * 0.02,
      rootAO: 0.45 + layer * 0.25,
    })
  }

  // ------------------------------------------------------------------
  // 2. MINOR SIDE (30%): Full scalp coverage from partX to minor temple
  // ------------------------------------------------------------------
  const minorCount = Math.floor(380 * densityScale)
  for (let i = 0; i < minorCount; i++) {
    const zNorm = rng()
    const xNorm = Math.pow(rng(), 1.1)
    const zStart = THREE.MathUtils.lerp(0.50, -0.76, zNorm)
    const availX = Math.max(0.18, 0.72 - Math.abs(partX))
    const xStart = partX + minorDir * xNorm * availX * 0.85

    const layer = rng()
    const lift = volumeLift * 0.55 * (0.6 + 0.5 * layer)

    const p0 = skullSurfacePoint(xStart, zStart, 0.02 + layer * 0.03)
    const sideReach = minorDir * (0.18 + (1 - xNorm) * 0.28)
    const fadeTrim = config.fadeSides * 0.18
    const drop = 0.36 - fadeTrim + rng() * 0.14

    const p1 = projectOutsideSkull(
      new THREE.Vector3(p0.x + sideReach * 0.35, p0.y + lift * 0.65, p0.z - 0.03),
      1.05 + layer * 0.04
    )
    const p2 = projectOutsideSkull(
      new THREE.Vector3(p0.x + sideReach * 0.75, p0.y - drop * 0.45, p0.z - 0.10),
      1.05 + layer * 0.03
    )
    const p3 = projectOutsideSkull(
      new THREE.Vector3(p0.x + sideReach, p0.y - drop, p0.z - 0.18),
      1.04
    )

    strands.push({
      points: [p0, p1, p2, p3],
      widthStart: 0.08 + (1 - layer) * 0.04,
      widthEnd: 0.024,
      rootAO: 0.45 + layer * 0.25,
    })
  }

  // ------------------------------------------------------------------
  // 3. CROWN, BACK & OCCIPITAL NAPE: Full 360° back-of-head coverage
  // ------------------------------------------------------------------
  const backCount = Math.floor(460 * densityScale)
  for (let i = 0; i < backCount; i++) {
    const angle = THREE.MathUtils.lerp(-Math.PI * 0.55, Math.PI * 0.55, i / backCount) + (rng() - 0.5) * 0.12
    const zFactor = rng()
    const radius = THREE.MathUtils.lerp(0.18, 0.72, zFactor)
    const xStart = Math.sin(angle) * radius
    const zStart = -0.22 - Math.cos(angle) * radius * 0.85
    const layer = rng()

    const p0 = skullSurfacePoint(xStart, zStart, 0.025 + layer * 0.035)
    const outX = Math.sin(angle) * 0.12
    const outZ = -Math.cos(angle) * 0.12
    const drop = 0.42 + rng() * 0.28 - config.fadeSides * 0.12

    const p1 = projectOutsideSkull(
      new THREE.Vector3(p0.x + outX * 0.6, p0.y + 0.03, p0.z + outZ * 0.6),
      1.06 + layer * 0.04
    )
    const p2 = projectOutsideSkull(
      new THREE.Vector3(p0.x + outX, p0.y - drop * 0.52, p0.z + outZ),
      1.05
    )
    const p3 = projectOutsideSkull(
      new THREE.Vector3(p0.x + outX * 0.85, p0.y - drop, p0.z + outZ * 0.8),
      1.04
    )

    strands.push({
      points: [p0, p1, p2, p3],
      widthStart: 0.095,
      widthEnd: 0.036,
      rootAO: 0.42 + layer * 0.24,
    })
  }

  // ------------------------------------------------------------------
  // 4. HERO WISPY FOREHEAD & CURTAIN STRANDS for organic realism
  // ------------------------------------------------------------------
  const flyawayCount = Math.floor(110 * densityScale)
  for (let i = 0; i < flyawayCount; i++) {
    const zStart = 0.28 + rng() * 0.26
    const xStart = partX + majorDir * rng() * 0.28
    const p0 = skullSurfacePoint(xStart, zStart, 0.04)
    const span = majorDir * (0.34 + rng() * 0.34)
    const lift = volumeLift * (0.9 + rng() * 0.35)

    const p1 = projectOutsideSkull(
      new THREE.Vector3(p0.x + span * 0.35, p0.y + lift, p0.z + 0.15),
      1.10
    )
    const p2 = projectOutsideSkull(
      new THREE.Vector3(p0.x + span * 0.72, p0.y + lift * 0.35 - 0.16, p0.z + 0.12),
      1.09
    )
    const p3 = projectOutsideSkull(
      new THREE.Vector3(p0.x + span, p0.y - (0.32 + rng() * 0.18), p0.z - 0.02),
      1.06
    )

    strands.push({
      points: [p0, p1, p2, p3],
      widthStart: 0.030,
      widthEnd: 0.009,
      rootAO: 0.65,
    })
  }

  const strandsGeo = buildMergedStrandsGeometry(strands, 14)
  const strandsMesh = new THREE.Mesh(strandsGeo, material)
  strandsMesh.renderOrder = 2
  strandsMesh.castShadow = true
  strandsMesh.receiveShadow = true
  group.add(strandsMesh)

  // ------------------------------------------------------------------
  // 5. INNER SCALP UNDER-CAP (tilted back behind forehead hairline)
  // ------------------------------------------------------------------
  const capGeo = new THREE.SphereGeometry(1, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.44)
  capGeo.scale(HEAD_RX * 1.015, HEAD_RY * 1.015, HEAD_RZ * 1.015)
  const capMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex).multiplyScalar(0.28),
    roughness: 0.9,
    metalness: 0.0,
  })
  const capMesh = new THREE.Mesh(capGeo, capMat)
  capMesh.position.copy(HEAD_CENTER)
  capMesh.rotation.x = -0.34 // tilts cap back so it never cuts across the forehead
  capMesh.renderOrder = 1
  group.add(capMesh)

  const dispose = () => {
    strandsGeo.dispose()
    capGeo.dispose()
    material.dispose()
    capMat.dispose()
    textures.colorMap.dispose()
    textures.alphaMap.dispose()
    textures.bumpMap.dispose()
    textures.roughnessMap.dispose()
  }

  return { group, textures, material, dispose }
}

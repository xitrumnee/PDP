export type FaceShape = 'Oval' | 'Round' | 'Square' | 'Heart' | 'Diamond' | 'Oblong'

export interface Landmark {
  x: number
  y: number
  z: number
}

export interface FaceMetrics {
  faceLength: number // forehead top to chin
  foreheadWidth: number
  cheekboneWidth: number
  jawWidth: number
  faceShape: FaceShape
  confidence: number
}

export interface FaceShapeAnalysis {
  faceShape: FaceShape
  foreheadToJawRatio: number
  confidence: number
  recommendedStyles: string[] // hairstyle ids
}

export interface CameraQuality {
  centered: boolean
  straight: boolean
  goodLighting: boolean
  score: number // 0-100
}

export interface TryOnAdjustments {
  colorIntensity: number // 0-1
  shine: number // 0-1
  volumeOffset: number // 0-1
  fitOffset: number // 0-1
}

export interface SavedLook {
  id: string
  createdAt: number
  imageDataUrl: string
  originalImageDataUrl: string
  hairstyleId: string
  hairstyleName: string
  faceShape: FaceShape
  colorId: string
  colorName: string
  adjustments: TryOnAdjustments
}

export interface RenderMode {
  type: 'preview' | 'hd'
}

export const DEFAULT_ADJUSTMENTS: TryOnAdjustments = {
  colorIntensity: 0.6,
  shine: 0.4,
  volumeOffset: 0.5,
  fitOffset: 0.5,
}

export type SidePartRatio = '7/3' | '6/4' | '8/2'

export interface SidePartConfig {
  partRatio: SidePartRatio
  partSide: 'left' | 'right'
  strandDensity: number // 0.3 - 1.0
  waveAmount: number // 0 - 1
  fadeSides: number // 0 - 1
  offsetX: number // -0.25 to 0.25
  offsetY: number // -0.25 to 0.25
  offsetZ: number // -0.25 to 0.25
  scale: number // 0.7 - 1.35
}

export const DEFAULT_SIDE_PART_CONFIG: SidePartConfig = {
  partRatio: '7/3',
  partSide: 'left',
  strandDensity: 0.9,
  waveAmount: 0.45,
  fadeSides: 0.65,
  offsetX: 0,
  offsetY: 0,
  offsetZ: 0,
  scale: 1,
}

export interface HeadPose3D {
  /** Normalized 2D center of forehead/crown anchor [0..1] in image space */
  anchorX: number
  anchorY: number
  /** Normalized width of head between temples [0..1] */
  headWidth: number
  /** Normalized height of face from chin to forehead [0..1] */
  headHeight: number
  /** Euler angles in radians */
  pitch: number
  yaw: number
  roll: number
  /** Confidence 0..1 */
  confidence: number
}
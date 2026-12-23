import type { FaceLandmarkerResult } from '@mediapipe/tasks-vision'
import type { HeadPose3D, Landmark } from '@/types'

/**
 * MediaPipe 468/478 landmark indices used for cranial & hairline 3D mapping:
 * - 10:  Top of forehead (trichion / hairline center)
 * - 152: Chin (menton)
 * - 234: Leftmost temple / zygion
 * - 454: Rightmost temple / zygion
 * - 168: Nose bridge / glabella
 * - 33:  Left eye outer corner
 * - 263: Right eye outer corner
 * - 127: Left upper temple
 * - 356: Right upper temple
 */
export function extractHeadPoseFromResult(
  result: FaceLandmarkerResult | null,
  aspectRatio = 16 / 9
): HeadPose3D | null {
  const landmarks = result?.faceLandmarks?.[0] as Landmark[] | undefined
  if (!landmarks || landmarks.length < 460) return null

  const forehead = landmarks[10]
  const chin = landmarks[152]
  const leftTemple = landmarks[234]
  const rightTemple = landmarks[454]
  const glabella = landmarks[168]
  const leftUpperTemple = landmarks[127]
  const rightUpperTemple = landmarks[356]

  if (
    !forehead ||
    !chin ||
    !leftTemple ||
    !rightTemple ||
    !glabella ||
    !leftUpperTemple ||
    !rightUpperTemple
  ) {
    return null
  }

  // Head width & height in normalized [0..1] image coordinates
  const dxTemple = (rightTemple.x - leftTemple.x) * aspectRatio
  const dyTemple = rightTemple.y - leftTemple.y
  const headWidth = Math.hypot(dxTemple, dyTemple) / aspectRatio

  const dxVert = (forehead.x - chin.x) * aspectRatio
  const dyVert = chin.y - forehead.y
  const headHeight = Math.hypot(dxVert, dyVert)

  // Compute cranial crown anchor slightly above landmark 10 (hairline -> crown center)
  const upX = (forehead.x - chin.x)
  const upY = (forehead.y - chin.y)
  // Anchor sits near the upper forehead / crown center
  const anchorX = (leftUpperTemple.x + rightUpperTemple.x) * 0.5 + upX * 0.08
  const anchorY = forehead.y - headHeight * 0.06

  // Extract 3D rotation (pitch, yaw, roll)
  let pitch = 0
  let yaw = 0
  let roll = 0

  const matrix = result?.facialTransformationMatrixes?.[0]?.data
  if (matrix && matrix.length === 16) {
    // Column-major 4x4 transformation matrix from MediaPipe
    const m00 = matrix[0]
    const m10 = matrix[1]
    const m20 = matrix[2]
    const m21 = matrix[6]
    const m22 = matrix[10]

    const sy = Math.sqrt(m00 * m00 + m10 * m10)
    if (sy > 1e-6) {
      pitch = Math.atan2(m21, m22)
      yaw = Math.atan2(-m20, sy)
      roll = Math.atan2(m10, m00)
    }
  } else {
    // Fallback geometric 3D pose estimation from landmarks
    roll = Math.atan2(rightTemple.y - leftTemple.y, (rightTemple.x - leftTemple.x) * aspectRatio)
    const leftDist = Math.hypot(glabella.x - leftTemple.x, glabella.y - leftTemple.y)
    const rightDist = Math.hypot(rightTemple.x - glabella.x, rightTemple.y - glabella.y)
    yaw = ((leftDist - rightDist) / Math.max(leftDist + rightDist, 1e-5)) * 1.15
    pitch = ((forehead.z - chin.z) / Math.max(headHeight, 1e-5)) * 0.9
  }

  return {
    anchorX,
    anchorY,
    headWidth,
    headHeight,
    pitch,
    yaw,
    roll,
    confidence: 0.95,
  }
}

/**
 * Exponential moving average smoother for jitter-free live 3D AR hair tracking.
 */
export function smoothHeadPose(
  prev: HeadPose3D | null,
  next: HeadPose3D,
  alpha = 0.35
): HeadPose3D {
  if (!prev) return next
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t
  return {
    anchorX: lerp(prev.anchorX, next.anchorX, alpha),
    anchorY: lerp(prev.anchorY, next.anchorY, alpha),
    headWidth: lerp(prev.headWidth, next.headWidth, alpha),
    headHeight: lerp(prev.headHeight, next.headHeight, alpha),
    pitch: lerp(prev.pitch, next.pitch, alpha),
    yaw: lerp(prev.yaw, next.yaw, alpha),
    roll: lerp(prev.roll, next.roll, alpha),
    confidence: lerp(prev.confidence, next.confidence, alpha),
  }
}

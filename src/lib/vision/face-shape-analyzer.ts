import { Landmark, FaceShape } from '@/types'

// MediaPipe 468 landmarks indices (based on standard schema)
// Face: nose, left brow, right brow, left eye, right eye, left ear, right ear, chin
// Outer: left ear, left eyebrow, left eye, left pupil, left iris,
//        left cheekbone, left jaw, left mouth, right mouth, right jaw,
//        right cheekbone, right pupil, right iris, right eye, right eyebrow, right ear
// Inner: left nostril, right nostril
export const FACE_LANDMARKS = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
  18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35,
  36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53,
  54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71,
  72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89,
  90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100,
]

export interface FaceDetection {
  landmarks: Landmark[]
  bbox: { x: number; y: number; width: number; height: number }
}

export class FaceShapeAnalyzer {
  /**
   * Analyze face shape from landmarks using geometric ratios.
   * Classic rule-of-thumb: oval faces have forehead ≈ jaw, square has jaw ≈ width.
   */
  analyzeFaceShape(landmarks: Landmark[]): FaceShape {
    if (landmarks.length < 68) {
      return 'Oval'
    }

    // MediaPipe indices:
    // Nose tip: 33, Left eye center: 36, Right eye center: 45, Mouth: 51 (inner), Chin: 8, Jaw corners: 9 & 10
    const noseTip = landmarks[33]
    const leftEye = landmarks[36]
    const rightEye = landmarks[45]
    const chin = landmarks[8]
    const leftJaw = landmarks[9]
    const rightJaw = landmarks[10]

    if (!noseTip || !leftEye || !rightEye || !chin || !leftJaw || !rightJaw) {
      return 'Oval'
    }

    // Face length: chin to forehead
    const faceLength = Math.abs(chin.y - landmarks[0].y) // nose tip
    // Horizontal widths at key levels
    const foreheadWidth = Math.abs(leftEye.x - rightEye.x)
    const jawWidth = Math.abs(leftJaw.x - rightJaw.x)

    // Cheekbone width (outer cheek points 13 & 217 in 478 schema; approximate with eye/jaw ratios)
    const cheekboneWidth = Math.abs(leftEye.x - rightEye.x) * 1.4

    const faceWidth = Math.max(foreheadWidth, jawWidth)
    const ratios = {
      foreheadToJawRatio: jawWidth / Math.max(foreheadWidth, 1e-6),
      cheekToJawRatio: cheekboneWidth / Math.max(faceWidth, 1e-6),
    }

    // Rule-based classification based on ratio patterns
    if (ratios.foreheadToJawRatio > 0.95 && ratios.cheekToJawRatio > 1.3) {
      return 'Heart'
    }
    if (ratios.foreheadToJawRatio > 0.95 && ratios.cheekToJawRatio > 0.9 && ratios.foreheadToJawRatio > 0.9) {
      return 'Square'
    }
    if (ratios.foreheadToJawRatio > 1.0) {
      return 'Oblong'
    }
    if (ratios.foreheadToJawRatio < 0.95 && ratios.cheekToJawRatio < 0.9) {
      return 'Round'
    }
    return 'Oval'
  }

  getForeheadToJawRatio(landmarks: Landmark[]): number {
    if (landmarks.length < 68) return 0
    const chin = landmarks[8]
    const leftJaw = landmarks[9]
    const rightJaw = landmarks[10]
    const leftEye = landmarks[36]
    const rightEye = landmarks[45]
    if (!chin || !leftJaw || !rightJaw || !leftEye || !rightEye) return 1;
    const jawWidth = Math.abs(leftJaw.x - rightJaw.x)
    const foreheadWidth = Math.abs(leftEye.x - rightEye.x)
    return jawWidth / Math.max(foreheadWidth, 1e-6)
  }
}

export const faceShapeAnalyzer = new FaceShapeAnalyzer()

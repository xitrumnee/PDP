import { z } from 'zod'
import { HAIR_STYLES, HairStyle } from '@/lib/data/hairstyles'
import { HAIR_COLORS, type HairColor } from '@/lib/data/colors'
import type { TryOnAdjustments } from '@/types'
import type { FaceShape } from '@/types'

/**
 * Get the hairstyle that best matches the given face shape.
 */
export function getBestStyleForFaceShape(
  faceShape: FaceShape
): HairStyle | undefined {
  return HAIR_STYLES.find((style) =>
    style.faceShapeRecommendation.includes(faceShape)
  )
}

/**
 * Get the hairstyle by its ID.
 */
export function getStyleById(id: string): HairStyle | undefined {
  return HAIR_STYLES.find((style) => style.id === id)
}

/**
 * Get all styles for a given category.
 */
export function getStylesByCategory(
  category: HairStyle['category']
): HairStyle[] {
  return HAIR_STYLES.filter((style) => style.category === category)
}

/**
 * Get all color options.
 */
export function getAllColors() {
  return HAIR_COLORS
}

/**
 * Validate try-on parameters using Zod.
 */
const tryOnSchema = z.object({
  imageDataUrl: z.string().url('Invalid image data URL'),
  styleId: z.string().refine(
    (id) => HAIR_STYLES.some((s) => s.id === id),
    { message: 'Invalid hairstyle ID' }
  ),
  colorId: z.string().refine(
    (id) => HAIR_COLORS.some((c) => c.id === id),
    { message: 'Invalid color ID' }
  ),
  adjustments: z.object({
    colorIntensity: z.number().min(0).max(1),
    shine: z.number().min(0).max(1),
    volumeOffset: z.number().min(0).max(1),
    fitOffset: z.number().min(0).max(1),
  }),
})

export type TryOnParams = z.infer<typeof tryOnSchema>

export function validateTryOnParams(params: unknown): TryOnParams {
  return tryOnSchema.parse(params)
}

/**
 * Mock / fallback simulation for when no API key is configured.
 * Generates a stylized preview by compositing the source image with a canvas overlay
 * that simulates the selected hairstyle & color. This lets the app work end-to-end
 * during local development without needing a generative API key.
 */
export function simulateTryOn(
  imageDataUrl: string,
  style: HairStyle,
  color: HairColor,
  adjustments: TryOnAdjustments
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')!

      // Draw original
      ctx.drawImage(img, 0, 0)

      // Apply simulated color tint based on color hex
      const hex = color.hex.replace('#', '')
      const r = parseInt(hex.slice(0, 2), 16) / 255
      const g = parseInt(hex.slice(2, 4), 16) / 255
      const b = parseInt(hex.slice(4, 6), 16) / 255

      ctx.globalAlpha = Math.min(adjustments.colorIntensity, 1) * 0.3
      ctx.fillStyle = `rgba(${r * 255}, ${g * 255}, ${b * 255}, 0.3)`
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.globalAlpha = 1

      // Simulate shine effect via gradient
      if (adjustments.shine > 0) {
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0)
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0)')
        gradient.addColorStop(
          1,
          `rgba(255, 255, 255, ${adjustments.shine * 0.5})`
        )
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, canvas.width, canvas.height / 4)
      }

      // For curly/wavy styles, apply a subtle blur simulation
      if (style.texture === 'Curly' || style.texture === 'Coily') {
        ctx.filter = 'blur(1px)'
        ctx.drawImage(img, 0, 0)
        ctx.filter = 'none'
      }

      // For long hair, add volume suggestion
      if (style.length === 'Long') {
        ctx.globalCompositeOperation = 'overlay'
        ctx.fillStyle = `rgba(255, 255, 255, ${adjustments.volumeOffset * 0.2})`
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.globalCompositeOperation = 'source-over'
      }

      const result = canvas.toDataURL('image/jpeg', 0.92)
      resolve(result)
    }
    img.src = imageDataUrl
  })
}

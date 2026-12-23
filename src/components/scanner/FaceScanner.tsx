'use client'

import { useRef, useEffect, useState, useCallback } from 'react'
import { MediaPipeClient } from '@/lib/vision/mediapipe-client'
import { faceShapeAnalyzer } from '@/lib/vision/face-shape-analyzer'
import type { FaceShape, Landmark } from '@/types'

export interface ScannerQuality {
  centered: boolean
  straight: boolean
  goodLighting: boolean
  score: number
}

interface FaceScannerProps {
  onCapture: (imageDataUrl: string) => void
  onQualityUpdate?: (quality: ScannerQuality) => void
  maxAttempts?: number
}

const INITIAL_QUALITY: ScannerQuality = {
  centered: false,
  straight: false,
  goodLighting: false,
  score: 0,
}

export default function FaceScanner({
  onCapture,
  onQualityUpdate,
  maxAttempts = 3,
}: FaceScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const clientRef = useRef<MediaPipeClient | null>(null)
  const [quality, setQuality] = useState<ScannerQuality>(INITIAL_QUALITY)
  const [faceShape, setFaceShape] = useState<FaceShape>('Oval')
  const [isScanning, setIsScanning] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [status, setStatus] = useState<'detecting' | 'ready' | 'poor'>('detecting')

  const handleQualityUpdate = (q: ScannerQuality) => {
    setQuality(q)
    onQualityUpdate?.(q)
  }

  const analyzeFrame = useCallback(async () => {
    const client = clientRef.current
    const video = videoRef.current
    if (!client || !video) return

    const result = await client.processFrame()
    if (!result) return

    // MediaPipe FaceLandmarkerResult has faceLandmarks[] (not multiFaceLandmarks)
    const faceLandmarks = result.faceLandmarks?.[0]
    if (!faceLandmarks || faceLandmarks.length < 68) {
      setStatus('poor')
      return
    }

    const shape = faceShapeAnalyzer.analyzeFaceShape(faceLandmarks)
    setFaceShape(shape)

    const noseTip = faceLandmarks[33]
    const leftEye = faceLandmarks[36]
    const rightEye = faceLandmarks[45]
    const chin = faceLandmarks[8]
    const leftJaw = faceLandmarks[9]
    const rightJaw = faceLandmarks[10]

    let centered = false
    let straight = false

    if (noseTip && leftEye && rightEye && chin && leftJaw && rightJaw) {
      centered = noseTip.x > 0.4 && noseTip.x < 0.6 && noseTip.y > 0.4 && noseTip.y < 0.7
      straight = leftEye.y > chin.y && rightEye.y > chin.y
    }

    const goodLighting = centered && straight

    const score = goodLighting ? 80 : 30
    const q: ScannerQuality = { centered, straight, goodLighting, score }
    setQuality(q)
    handleQualityUpdate(q)

    setStatus(centered && straight ? 'ready' : 'poor')
  }, [])

  const captureAndAnalyze = useCallback(async () => {
    if (attempts >= maxAttempts) return
    setIsScanning(true)

    if (!clientRef.current) {
      const client = new MediaPipeClient()
      await client.initialize(videoRef.current!, canvasRef.current!)
      clientRef.current = client
    }

    await analyzeFrame()

    if (quality.score >= 70) {
      const video = videoRef.current
      const canvas = canvasRef.current
      if (video && canvas) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(video, 0, 0)
          const imageDataUrl = canvas.toDataURL('image/jpeg', 0.9)
          onCapture(imageDataUrl)
        }
      }
    }

    setIsScanning(false)
  }, [analyzeFrame, onCapture, attempts, maxAttempts, quality.score])

  useEffect(() => {
    if (isScanning) {
      captureAndAnalyze()
    }
  }, [isScanning, analyzeFrame])

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden bg-lux-surface border border-lux-border">
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover"
        autoPlay
        muted
        playsInline
        style={{ display: 'block' }}
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Centered oval frame reticle */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="relative w-3/4 h-4/5">
          <div className="absolute inset-0 rounded-full border-2 border-lux-border-lighter" />
          <div className="absolute inset-1 rounded-full border border-lux-border-lighter" />
          <div className="absolute inset-4 rounded-full border border-lux-border-lighter" />
          <div className="absolute inset-7 rounded-full border border-lux-border-lighter" />
          <div className="absolute -inset-8 w-1/2 h-1/2 border-2 border-dashed border-lux-border-lighter rounded-full" />
        </div>
      </div>

      {/* Face shape badge */}
      {faceShape !== 'Oval' && (
        <div className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-lux-surface-elev border border-lux-border text-sm">
          <span className="text-lux-gold font-semibold">{faceShape}</span>
          <span className="text-lux-muted ml-2 text-xs">({faceShape})</span>
        </div>
      )}

      {/* Status text */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-sm bg-lux-surface-elev/80 px-4 py-2 rounded-full border border-lux-border">
        {status === 'ready'
          ? 'Perfect! Capturing...'
          : status === 'poor'
            ? 'Adjust your position'
            : 'Scanning...'}
      </div>

      {/* Quality indicator */}
      <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-lux-surface-elev/80 border border-lux-border text-sm">
        <span className="text-lux-muted">Quality: {quality.score}</span>
        <span className={quality.score >= 70 ? 'text-green-400 ml-1' : 'text-yellow-400 ml-1'}>
          {quality.score >= 70 ? '●' : '○'}
        </span>
      </div>
    </div>
  )
}
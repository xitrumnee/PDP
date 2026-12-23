'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import * as THREE from 'three'
import { useStudioStore } from '@/store/useStudioStore'
import { MediaPipeClient } from '@/lib/vision/mediapipe-client'
import { extractHeadPoseFromResult, smoothHeadPose } from '@/lib/vision/head-pose-3d'
import { buildSidePart3DHair, createHeadOccluder } from '@/lib/three/side-part-hair'
import type { HeadPose3D } from '@/types'

const DEFAULT_COLOR_HEX = '#2A1A1A'

export default function TryOnCanvas() {
  const {
    originalImage,
    styledImage,
    selectedStyle,
    selectedColor,
    adjustments,
    sidePartConfig,
    studioSourceMode,
    setStyledImage,
    setFaceShape,
  } = useStudioStore()

  const containerRef = useRef<HTMLDivElement>(null)
  const webglCanvasRef = useRef<HTMLCanvasElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const [cameraError, setCameraError] = useState<string | null>(null)
  const [trackingStatus, setTrackingStatus] = useState<'idle' | 'loading' | 'tracking' | 'no-face'>('idle')
  const [turntableRot, setTurntableRot] = useState({ yaw: 0.25, pitch: 0.08 })
  const isDraggingRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })

  const poseRef = useRef<HeadPose3D | null>(null)
  const mediaPipeRef = useRef<MediaPipeClient | null>(null)

  // Three.js scene refs
  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer
    scene: THREE.Scene
    camera: THREE.PerspectiveCamera
    hairRoot: THREE.Group
    occluderGroup: THREE.Group
    hairDispose: (() => void) | null
  } | null>(null)

  // Determine effective color
  const activeColorHex = selectedColor?.hex || DEFAULT_COLOR_HEX

  // Initialize Three.js WebGL renderer & lighting once
  useEffect(() => {
    const canvas = webglCanvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.outputColorSpace = THREE.SRGBColorSpace

    const scene = new THREE.Scene()

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50
    )
    camera.position.set(0, 0, 5.2)

    // Studio 3-point hair lighting for realistic anisotropic specular & rim sheen
    const ambient = new THREE.AmbientLight('#fff8f0', 0.65)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight('#fff5ea', 2.4)
    keyLight.position.set(2.5, 4.2, 3.8)
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight('#d8e4ff', 0.9)
    fillLight.position.set(-3.2, 1.5, 2.2)
    scene.add(fillLight)

    const rimLight = new THREE.DirectionalLight('#ffe4c4', 1.65)
    rimLight.position.set(-1.5, 3.0, -3.5)
    scene.add(rimLight)

    const hairRoot = new THREE.Group()
    scene.add(hairRoot)

    const occluderGroup = createHeadOccluder(studioSourceMode === '3d-turntable')
    hairRoot.add(occluderGroup)

    threeRef.current = {
      renderer,
      scene,
      camera,
      hairRoot,
      occluderGroup,
      hairDispose: null,
    }

    const handleResize = () => {
      if (!container || !threeRef.current) return
      const w = container.clientWidth
      const h = Math.max(1, container.clientHeight)
      threeRef.current.renderer.setSize(w, h, false)
      threeRef.current.camera.aspect = w / h
      threeRef.current.camera.updateProjectionMatrix()
    }

    handleResize()
    const observer = new ResizeObserver(handleResize)
    observer.observe(container)

    return () => {
      observer.disconnect()
      threeRef.current?.hairDispose?.()
      renderer.dispose()
      threeRef.current = null
    }
  }, [])

  // Rebuild occluder visibility when switching between 3D turntable and AR/Photo mode
  useEffect(() => {
    const ctx = threeRef.current
    if (!ctx) return
    ctx.hairRoot.remove(ctx.occluderGroup)
    const nextOccluder = createHeadOccluder(studioSourceMode === '3d-turntable')
    ctx.occluderGroup = nextOccluder
    ctx.hairRoot.add(nextOccluder)
  }, [studioSourceMode])

  // Rebuild 3D Side Part Hair mesh whenever style, color, or hair geometry parameters change
  useEffect(() => {
    const ctx = threeRef.current
    if (!ctx) return

    // Remove previous hair mesh
    const oldHair = ctx.hairRoot.getObjectByName('SidePart3DHair')
    if (oldHair) ctx.hairRoot.remove(oldHair)
    ctx.hairDispose?.()

    // Derive ratio override if user picked side-part-64 or side-part-82 from drawer
    const effectiveConfig = { ...sidePartConfig }
    if (selectedStyle?.id === 'side-part-64') effectiveConfig.partRatio = '6/4'
    else if (selectedStyle?.id === 'side-part-82') effectiveConfig.partRatio = '8/2'
    else if (selectedStyle?.id === 'side-part-73') effectiveConfig.partRatio = '7/3'

    const built = buildSidePart3DHair(effectiveConfig, adjustments, activeColorHex)
    ctx.hairRoot.add(built.group)
    ctx.hairDispose = built.dispose
  }, [
    selectedStyle?.id,
    activeColorHex,
    adjustments.colorIntensity,
    adjustments.shine,
    adjustments.volumeOffset,
    sidePartConfig.partRatio,
    sidePartConfig.partSide,
    sidePartConfig.strandDensity,
    sidePartConfig.waveAmount,
    sidePartConfig.fadeSides,
  ])

  // Detect 3D head pose on uploaded photo
  useEffect(() => {
    if (studioSourceMode !== 'photo' || !originalImage) return
    let cancelled = false

    const runPhotoDetection = async () => {
      setTrackingStatus('loading')
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = async () => {
        if (cancelled) return
        if (!mediaPipeRef.current) {
          mediaPipeRef.current = new MediaPipeClient()
        }
        const result = await mediaPipeRef.current.detectImage(img)
        if (cancelled) return
        const aspect = img.width / Math.max(1, img.height)
        const detected = extractHeadPoseFromResult(result, aspect)
        if (detected) {
          poseRef.current = detected
          setTrackingStatus('tracking')
          setFaceShape('Oval', detected.confidence, 1.0)
        } else {
          // Reasonable centered portrait fallback if face not detected
          poseRef.current = {
            anchorX: 0.5,
            anchorY: 0.34,
            headWidth: 0.24,
            headHeight: 0.36,
            pitch: 0,
            yaw: 0,
            roll: 0,
            confidence: 0.4,
          }
          setTrackingStatus('no-face')
        }
      }
      img.src = originalImage
    }

    runPhotoDetection()
    return () => {
      cancelled = true
    }
  }, [studioSourceMode, originalImage, setFaceShape])

  // Live Webcam 3D AR Tracking Loop
  useEffect(() => {
    if (studioSourceMode !== 'webcam') return
    let cancelled = false
    let stream: MediaStream | null = null
    let rafId = 0

    const startWebcam = async () => {
      setCameraError(null)
      setTrackingStatus('loading')
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()

        if (!mediaPipeRef.current) {
          mediaPipeRef.current = new MediaPipeClient()
        }
        if (!mediaPipeRef.current.isReady()) {
          await mediaPipeRef.current.initialize(video)
        }

        const loop = async () => {
          if (cancelled) return
          if (video.readyState >= 2 && mediaPipeRef.current?.isReady()) {
            const res = await mediaPipeRef.current.processFrame()
            const aspect = video.videoWidth / Math.max(1, video.videoHeight)
            const nextPose = extractHeadPoseFromResult(res, aspect)
            if (nextPose) {
              poseRef.current = smoothHeadPose(poseRef.current, nextPose, 0.38)
              setTrackingStatus('tracking')
            } else {
              setTrackingStatus('no-face')
            }
          }
          rafId = requestAnimationFrame(loop)
        }
        rafId = requestAnimationFrame(loop)
      } catch (err) {
        setCameraError(
          err instanceof Error ? err.message : 'Unable to access camera'
        )
        setTrackingStatus('no-face')
      }
    }

    startWebcam()

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [studioSourceMode])

  // Main Three.js Render Loop (maps 3D hair to HeadPose3D or Turntable)
  useEffect(() => {
    let rafId = 0

    const renderFrame = (timeMs: number) => {
      const ctx = threeRef.current
      if (ctx) {
        const { renderer, scene, camera, hairRoot } = ctx
        const t = timeMs * 0.001

        if (studioSourceMode === '3d-turntable') {
          hairRoot.position.set(
            sidePartConfig.offsetX,
            0.2 + sidePartConfig.offsetY,
            sidePartConfig.offsetZ
          )
          const s = 1.15 * sidePartConfig.scale
          hairRoot.scale.set(s, s, s)
          hairRoot.rotation.set(turntableRot.pitch, turntableRot.yaw, 0, 'YXZ')
        } else {
          const pose = poseRef.current || {
            anchorX: 0.5,
            anchorY: 0.34,
            headWidth: 0.23,
            headHeight: 0.34,
            pitch: 0,
            yaw: 0,
            roll: 0,
            confidence: 0.5,
          }

          // Convert normalized [0..1] image space to world coordinates at z=0
          const vFovRad = THREE.MathUtils.degToRad(camera.fov)
          const worldHeightAtZ0 = 2 * Math.tan(vFovRad / 2) * camera.position.z
          const worldWidthAtZ0 = worldHeightAtZ0 * camera.aspect

          // Mirror X in webcam mode so it feels like a natural mirror
          const nx = studioSourceMode === 'webcam' ? 1 - pose.anchorX : pose.anchorX
          const wx = (nx - 0.5) * worldWidthAtZ0 + sidePartConfig.offsetX * 1.5
          const wy = (0.5 - pose.anchorY) * worldHeightAtZ0 + sidePartConfig.offsetY * 1.5
          const wz = sidePartConfig.offsetZ * 1.5

          hairRoot.position.set(wx, wy, wz)

          // Scale 3D hair to exact cranial width
          const targetWorldWidth = pose.headWidth * worldWidthAtZ0
          const fitScale = 0.85 + adjustments.fitOffset * 0.35
          const hairScale = (targetWorldWidth / 1.52) * fitScale * sidePartConfig.scale
          hairRoot.scale.set(hairScale, hairScale, hairScale)

          const yawSign = studioSourceMode === 'webcam' ? -1 : 1
          const rollSign = studioSourceMode === 'webcam' ? -1 : 1
          hairRoot.rotation.set(
            pose.pitch,
            pose.yaw * yawSign,
            pose.roll * rollSign,
            'YXZ'
          )
        }

        // Subtle living micro-sway
        const hairMesh = hairRoot.getObjectByName('SidePart3DHair')
        if (hairMesh) {
          hairMesh.rotation.z = Math.sin(t * 1.4) * 0.006
          hairMesh.rotation.x = Math.cos(t * 1.1) * 0.004
        }

        renderer.render(scene, camera)
      }
      rafId = requestAnimationFrame(renderFrame)
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => cancelAnimationFrame(rafId)
  }, [
    studioSourceMode,
    turntableRot,
    sidePartConfig.offsetX,
    sidePartConfig.offsetY,
    sidePartConfig.offsetZ,
    sidePartConfig.scale,
    adjustments.fitOffset,
  ])

  // Capture composite snapshot (photo/video + 3D WebGL hair) for Before/After & Lookbook
  const handleCaptureComposite = useCallback(() => {
    const container = containerRef.current
    const webglCanvas = webglCanvasRef.current
    if (!container || !webglCanvas) return

    const out = document.createElement('canvas')
    out.width = webglCanvas.width
    out.height = webglCanvas.height
    const ctx = out.getContext('2d')
    if (!ctx) return

    const drawOverlayAndSave = () => {
      ctx.drawImage(webglCanvas, 0, 0, out.width, out.height)
      setStyledImage(out.toDataURL('image/jpeg', 0.92))
    }

    if (studioSourceMode === 'webcam' && videoRef.current) {
      ctx.save()
      ctx.translate(out.width, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(videoRef.current, 0, 0, out.width, out.height)
      ctx.restore()
      drawOverlayAndSave()
    } else if (studioSourceMode === 'photo' && originalImage) {
      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0, out.width, out.height)
        drawOverlayAndSave()
      }
      img.src = originalImage
    } else {
      ctx.fillStyle = '#181615'
      ctx.fillRect(0, 0, out.width, out.height)
      drawOverlayAndSave()
    }
  }, [studioSourceMode, originalImage, setStyledImage])

  // Pointer drag for 360° 3D Turntable inspection
  const onPointerDown = (e: React.PointerEvent) => {
    if (studioSourceMode !== '3d-turntable') return
    isDraggingRef.current = true
    lastPointerRef.current = { x: e.clientX, y: e.clientY }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || studioSourceMode !== '3d-turntable') return
    const dx = e.clientX - lastPointerRef.current.x
    const dy = e.clientY - lastPointerRef.current.y
    lastPointerRef.current = { x: e.clientX, y: e.clientY }
    setTurntableRot((prev) => ({
      yaw: prev.yaw + dx * 0.01,
      pitch: THREE.MathUtils.clamp(prev.pitch + dy * 0.008, -0.6, 0.7),
    }))
  }

  const onPointerUp = () => {
    isDraggingRef.current = false
  }

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className="relative w-full aspect-[4/3] md:aspect-video rounded-2xl bg-gradient-to-b from-[#1f1c1a] to-[#110f0e] border border-lux-border overflow-hidden select-none touch-none"
    >
      {/* Background Source: Webcam or Uploaded Photo */}
      {studioSourceMode === 'webcam' && (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover -scale-x-100"
        />
      )}

      {studioSourceMode === 'photo' && originalImage && (
        <img
          src={originalImage}
          alt="Portrait source"
          className="absolute inset-0 w-full h-full object-contain bg-black/40"
        />
      )}

      {/* 100% 3D WebGL Hair Mapping Layer */}
      <canvas
        ref={webglCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Status & Controls HUD */}
      <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
        <span className="px-3 py-1 rounded-full text-xs font-medium bg-black/65 backdrop-blur-md border border-lux-border text-lux-gold">
          3D Side Part {sidePartConfig.partRatio} ({sidePartConfig.partSide === 'left' ? 'Trái' : 'Phải'})
        </span>
        {studioSourceMode !== '3d-turntable' && (
          <span
            className={`px-2.5 py-1 rounded-full text-xs backdrop-blur-md border ${
              trackingStatus === 'tracking'
                ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                : trackingStatus === 'loading'
                  ? 'bg-amber-950/70 border-amber-500/40 text-amber-300'
                  : 'bg-black/60 border-lux-border text-lux-muted'
            }`}
          >
            {trackingStatus === 'tracking'
              ? '● 3D Face Mapped'
              : trackingStatus === 'loading'
                ? 'Detecting 3D Face...'
                : 'Adjust Face / Use Manual Fit'}
          </span>
        )}
      </div>

      {studioSourceMode === '3d-turntable' && (
        <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full text-xs bg-black/60 backdrop-blur-md border border-lux-border text-lux-muted pointer-events-none">
          Kéo chuột để xoay 360° kiểm tra tóc 3D
        </div>
      )}

      {/* Capture Composite Snapshot Button */}
      <button
        type="button"
        onClick={handleCaptureComposite}
        className="absolute bottom-3 right-3 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-lux-gold text-lux-ink hover:bg-lux-gold-hover shadow-lg transition-colors cursor-pointer"
      >
        {styledImage ? 'Cập nhật ảnh Before/After' : 'Chụp ảnh kết quả'}
      </button>

      {cameraError && studioSourceMode === 'webcam' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6 text-center">
          <div className="max-w-sm space-y-2">
            <p className="text-sm font-medium text-red-400">Không thể mở Camera</p>
            <p className="text-xs text-lux-muted">{cameraError}</p>
          </div>
        </div>
      )}
    </div>
  )
}

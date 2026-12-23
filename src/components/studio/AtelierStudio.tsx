'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import {
  ATELIER_STYLES,
  SALON_COLORS,
  createAtelierSceneRig,
  type AtelierDebugView,
  type AtelierSceneRig,
  type AtelierStyleId,
} from '@/lib/three/atelier-hair-engine'
import './atelier-studio.css'

type AppMode = 'studio' | 'mapping' | 'glb'
type CamPreset = 'threequarter' | 'front' | 'side' | 'closeup'

const CAM_PRESETS: Record<CamPreset, { label: string; pos: [number, number, number]; target: [number, number, number] }> = {
  threequarter: { label: 'Góc 3/4', pos: [0.24, 0.075, 0.56], target: [0, 0.015, 0.01] },
  front: { label: 'Chính diện', pos: [0.0, 0.045, 0.6], target: [0, 0.01, 0.0] },
  side: { label: 'Cạnh bên', pos: [0.58, 0.04, 0.03], target: [0, 0.01, -0.01] },
  closeup: { label: 'Cận cảnh sợi', pos: [0.11, 0.125, 0.28], target: [0, 0.075, 0.03] },
}

const MEDIAPIPE_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
const MEDIAPIPE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

export default function AtelierStudio() {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const photoRef = useRef<HTMLImageElement>(null)

  const rigRef = useRef<AtelierSceneRig | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const camGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const landmarkerRef = useRef<FaceLandmarker | null>(null)
  const loadedGlbRef = useRef<THREE.Object3D | null>(null)

  // UI state
  const [appMode, setAppMode] = useState<AppMode>('studio')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [activeCam, setActiveCam] = useState<CamPreset>('threequarter')
  const [currentStyle, setCurrentStyle] = useState<AtelierStyleId>('side-part')
  const [colorHex, setColorHex] = useState('#191513')
  const [colorName, setColorName] = useState('Đen tự nhiên')
  const [specScale, setSpecScale] = useState(1.0)
  const [lengthScale, setLengthScale] = useState(1.0)
  const [volumeScale, setVolumeScale] = useState(1.0)
  const [lightAngle, setLightAngle] = useState(38)
  const [debugView, setDebugView] = useState<AtelierDebugView>('normal')
  const [useGlbShader, setUseGlbShader] = useState(true)
  const [dropActive, setDropActive] = useState(false)

  // Stats
  const [cardCount, setCardCount] = useState(0)
  const [trisCount, setTrisCount] = useState(0)
  const [fps, setFps] = useState(60)

  // Mapping state
  const [mpBadge, setMpBadge] = useState('Chờ nguồn')
  const [mpStatus, setMpStatus] = useState<{ text: string; kind: '' | 'ok' | 'error' }>({
    text: 'Tự động căn góc đầu 3D bằng MediaPipe FaceLandmarker trực tiếp trên trình duyệt.',
    kind: '',
  })
  const [mediaActive, setMediaActive] = useState<'none' | 'video' | 'photo'>('none')
  const [mapCfg, setMapCfg] = useState({ x: 0, y: 0, z: 0, scale: 1 })
  const mapCfgRef = useRef(mapCfg)
  const appModeRef = useRef<AppMode>(appMode)
  mapCfgRef.current = mapCfg
  appModeRef.current = appMode

  // GLB state
  const [glbBadge, setGlbBadge] = useState('Trống')
  const [glbStatus, setGlbStatus] = useState<{ text: string; kind: '' | 'ok' | 'error' }>({
    text: 'Hỗ trợ kéo thả file .GLB / .GLTF trực tiếp vào màn hình. Tự động căn tâm lên hộp sọ.',
    kind: '',
  })
  const [hasGlb, setHasGlb] = useState(false)

  // Toast
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const showToast = useCallback((msg: string, ms = 2600) => {
    setToast(msg)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(''), ms)
  }, [])

  // Init Three.js Scene + OrbitControls + Rig
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    })
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.0
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.04, 20)
    camera.position.set(0.24, 0.075, 0.56)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minDistance = 0.24
    controls.maxDistance = 1.25
    controls.maxPolarAngle = Math.PI * 0.68
    controls.target.set(0, 0.015, 0.01)
    controls.update()
    controls.addEventListener('start', () => {
      camGoalRef.current = null
    })

    const rig = createAtelierSceneRig(scene, maxAniso)
    const { count, tris } = rig.rebuildHair('side-part', 1.0, 1.0)
    rig.applyHairColor('#191513')
    setCardCount(count)
    setTrisCount(tris)

    rendererRef.current = renderer
    sceneRef.current = scene
    cameraRef.current = camera
    controlsRef.current = controls
    rigRef.current = rig

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener('resize', onResize)

    const tmpMat = new THREE.Matrix4()
    const tmpPos = new THREE.Vector3()
    const tmpQuat = new THREE.Quaternion()
    const tmpScale = new THREE.Vector3()

    let rafId = 0
    let frames = 0
    let lastFps = performance.now()
    let lastVideoT = -1

    const animate = () => {
      rafId = requestAnimationFrame(animate)

      if (camGoalRef.current) {
        camera.position.lerp(camGoalRef.current.pos, 0.09)
        controls.target.lerp(camGoalRef.current.target, 0.09)
        if (camera.position.distanceTo(camGoalRef.current.pos) < 0.004) {
          camGoalRef.current = null
        }
      }

      const videoEl = videoRef.current
      if (
        appModeRef.current === 'mapping' &&
        mediaStreamRef.current &&
        landmarkerRef.current &&
        videoEl &&
        videoEl.readyState >= 2
      ) {
        if (videoEl.currentTime !== lastVideoT) {
          lastVideoT = videoEl.currentTime
          try {
            const res = landmarkerRef.current.detectForVideo(videoEl, performance.now())
            const matArr = res?.facialTransformationMatrixes?.[0]?.data
            if (matArr && matArr.length === 16) {
              tmpMat.fromArray(matArr)
              tmpMat.decompose(tmpPos, tmpQuat, tmpScale)
              const cfg = mapCfgRef.current
              const targetPos = new THREE.Vector3(tmpPos.x * 0.011 + cfg.x, tmpPos.y * 0.011 + cfg.y, cfg.z)
              rig.headRoot.position.lerp(targetPos, 0.3)
              rig.headRoot.quaternion.slerp(tmpQuat, 0.3)
              rig.headRoot.scale.setScalar(cfg.scale)
            }
          } catch {
            // ignore transient frame error
          }
        }
      }

      controls.update()
      renderer.render(scene, camera)

      frames++
      const now = performance.now()
      if (now - lastFps >= 500) {
        setFps(Math.round((frames * 1000) / (now - lastFps)))
        frames = 0
        lastFps = now
      }
    }

    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop())
      landmarkerRef.current?.close()
      controls.dispose()
      rig.dispose()
      renderer.dispose()
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  // Sync style / length / volume
  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    const { count, tris } = rig.rebuildHair(currentStyle, lengthScale, volumeScale)
    rig.setDebugView(debugView)
    setCardCount(count)
    setTrisCount(tris)
  }, [currentStyle, lengthScale, volumeScale, debugView])

  // Sync hair color
  useEffect(() => {
    rigRef.current?.applyHairColor(colorHex)
  }, [colorHex])

  // Sync specular
  useEffect(() => {
    rigRef.current?.setHairUniform('uSpecScale', specScale)
  }, [specScale])

  // Sync light angle
  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    const rad = THREE.MathUtils.degToRad(lightAngle)
    rig.keyLight.position.set(Math.sin(rad) * 0.92, 0.68, Math.cos(rad) * 0.88)
    rig.setHairUniform('uKeyDir', rig.keyLight.position.clone().normalize())
  }, [lightAngle])

  const goToPreset = useCallback((name: CamPreset) => {
    const p = CAM_PRESETS[name]
    camGoalRef.current = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target),
    }
    setActiveCam(name)
  }, [])

  // Mode switch
  const switchMode = useCallback(
    (mode: AppMode) => {
      setAppMode(mode)
      const rig = rigRef.current
      const controls = controlsRef.current
      if (!rig || !controls) return

      if (mode === 'mapping') {
        rig.bustGroup.visible = false
        controls.enabled = false
        goToPreset('front')
        rig.headRoot.position.set(mapCfgRef.current.x, mapCfgRef.current.y, mapCfgRef.current.z)
        rig.headRoot.scale.setScalar(mapCfgRef.current.scale)
      } else {
        rig.bustGroup.visible = true
        controls.enabled = true
        rig.headRoot.position.set(0, 0, 0)
        rig.headRoot.rotation.set(0, 0, 0)
        rig.headRoot.scale.setScalar(1)
      }

      if (mode === 'glb' && loadedGlbRef.current) {
        rig.glbGroup.visible = true
        rig.hairGroup.visible = false
      } else {
        rig.glbGroup.visible = false
        rig.hairGroup.visible = true
      }
    },
    [goToPreset]
  )

  // Manual mapCfg update when no live face tracking
  useEffect(() => {
    if (appMode === 'mapping' && !mediaStreamRef.current && rigRef.current) {
      rigRef.current.headRoot.position.set(mapCfg.x, mapCfg.y, mapCfg.z)
      rigRef.current.headRoot.scale.setScalar(mapCfg.scale)
    }
  }, [appMode, mapCfg])

  // MediaPipe helper
  const ensureLandmarker = async (runningMode: 'VIDEO' | 'IMAGE') => {
    if (landmarkerRef.current) {
      try {
        await landmarkerRef.current.setOptions({ runningMode })
      } catch {
        // continue
      }
      return landmarkerRef.current
    }
    setMpBadge('Đang tải AI')
    setMpStatus({ text: 'Đang nạp MediaPipe FaceLandmarker...', kind: '' })
    try {
      const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM)
      const fl = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: MEDIAPIPE_MODEL,
          delegate: 'GPU',
        },
        outputFacialTransformationMatrixes: true,
        runningMode,
        numFaces: 1,
      })
      landmarkerRef.current = fl
      setMpBadge('AI Sẵn sàng')
      setMpStatus({ text: 'Đã kích hoạt nhận diện 3D khuôn mặt.', kind: 'ok' })
      return fl
    } catch {
      setMpBadge('Thủ công')
      setMpStatus({
        text: 'Không tải được MediaPipe (kiểm tra mạng). Bạn vẫn căn chỉnh bằng thanh trượt bên dưới.',
        kind: 'error',
      })
      return null
    }
  }

  const stopMedia = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop())
      mediaStreamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
    setMediaActive('none')
    setMpBadge('Chờ nguồn')
  }

  const handleStartCamera = async () => {
    stopMedia()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      })
      mediaStreamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setMediaActive('video')
      setMpBadge('Camera bật')
      await ensureLandmarker('VIDEO')
    } catch {
      setMpStatus({
        text: 'Không truy cập được Camera. Hãy cấp quyền hoặc tải ảnh chân dung lên.',
        kind: 'error',
      })
    }
  }

  const handleFacePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    stopMedia()
    const url = URL.createObjectURL(f)
    const photoEl = photoRef.current
    if (!photoEl) return
    photoEl.onload = async () => {
      setMediaActive('photo')
      setMpBadge('Ảnh đã tải')
      const fl = await ensureLandmarker('IMAGE')
      if (fl && rigRef.current) {
        try {
          const res = fl.detect(photoEl)
          const arr = res?.facialTransformationMatrixes?.[0]?.data
          if (arr && arr.length === 16) {
            const mat = new THREE.Matrix4().fromArray(arr)
            const pos = new THREE.Vector3()
            const quat = new THREE.Quaternion()
            const scale = new THREE.Vector3()
            mat.decompose(pos, quat, scale)
            rigRef.current.headRoot.position.set(
              pos.x * 0.011 + mapCfgRef.current.x,
              pos.y * 0.011 + mapCfgRef.current.y,
              mapCfgRef.current.z
            )
            rigRef.current.headRoot.quaternion.copy(quat)
            rigRef.current.headRoot.scale.setScalar(mapCfgRef.current.scale)
            showToast('Đã khớp góc đầu từ ảnh chân dung.')
          }
        } catch {
          // ignore
        }
      }
    }
    photoEl.src = url
    e.target.value = ''
  }

  // GLB loader
  const loadGlbFile = useCallback(
    (file?: File) => {
      if (!file || !rigRef.current) return
      const rig = rigRef.current
      const url = URL.createObjectURL(file)
      setGlbBadge('Đang nạp...')
      const loader = new GLTFLoader()
      loader.load(
        url,
        (gltf) => {
          URL.revokeObjectURL(url)
          if (loadedGlbRef.current) rig.glbGroup.remove(loadedGlbRef.current)
          const model = gltf.scene
          const box = new THREE.Box3().setFromObject(model)
          const size = box.getSize(new THREE.Vector3())
          const center = box.getCenter(new THREE.Vector3())
          const maxD = Math.max(size.x, size.y, size.z, 0.001)
          model.position.sub(center)
          model.scale.setScalar(0.26 / maxD)

          if (useGlbShader) {
            model.traverse((o) => {
              if ((o as THREE.Mesh).isMesh) {
                ;(o as THREE.Mesh).material = rig.hairCoreMat
              }
            })
          }

          loadedGlbRef.current = model
          rig.glbGroup.add(model)
          rig.glbGroup.visible = true
          rig.hairGroup.visible = false
          setHasGlb(true)
          setGlbBadge(file.name.slice(0, 12))
          setGlbStatus({ text: `Đã nạp ${file.name}.`, kind: 'ok' })
          switchMode('glb')
          showToast('Đã nạp mô hình .GLB thành công.')
        },
        undefined,
        () => {
          URL.revokeObjectURL(url)
          setGlbBadge('Lỗi')
          setGlbStatus({ text: 'Không đọc được file .GLB/.GLTF này.', kind: 'error' })
        }
      )
    },
    [showToast, switchMode, useGlbShader]
  )

  const handleClearGlb = () => {
    const rig = rigRef.current
    if (rig && loadedGlbRef.current) {
      rig.glbGroup.remove(loadedGlbRef.current)
      loadedGlbRef.current = null
    }
    if (rig) {
      rig.glbGroup.visible = false
      rig.hairGroup.visible = true
    }
    setHasGlb(false)
    setGlbBadge('Trống')
  }

  // Drag & Drop GLB
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      e.preventDefault()
      setDropActive(true)
    }
    const onDragLeave = (e: DragEvent) => {
      if (!e.relatedTarget) setDropActive(false)
    }
    const onDrop = (e: DragEvent) => {
      e.preventDefault()
      setDropActive(false)
      const file = e.dataTransfer?.files?.[0]
      if (file && /\.(glb|gltf)$/i.test(file.name)) loadGlbFile(file)
    }
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [loadGlbFile])

  // Capture PNG
  const handleCapture = () => {
    const renderer = rendererRef.current
    const scene = sceneRef.current
    const camera = cameraRef.current
    if (!renderer || !scene || !camera) return
    renderer.render(scene, camera)
    const out = document.createElement('canvas')
    out.width = renderer.domElement.width
    out.height = renderer.domElement.height
    const g = out.getContext('2d')
    if (!g) return

    if (mediaActive === 'video' && videoRef.current && videoRef.current.videoWidth > 0) {
      g.save()
      g.translate(out.width, 0)
      g.scale(-1, 1)
      g.drawImage(videoRef.current, 0, 0, out.width, out.height)
      g.restore()
    } else if (mediaActive === 'photo' && photoRef.current && photoRef.current.naturalWidth > 0) {
      g.drawImage(photoRef.current, 0, 0, out.width, out.height)
    }
    g.drawImage(renderer.domElement, 0, 0, out.width, out.height)

    const a = document.createElement('a')
    a.download = `atelier-hair-${currentStyle}-${Date.now()}.png`
    a.href = out.toDataURL('image/png')
    a.click()
    showToast('Đã chụp và lưu ảnh PNG.')
  }

  return (
    <div className="atelier-root">
      {/* Media layer for Mapping Ảnh / Cam */}
      <div className={`atelier-media-layer ${appMode === 'mapping' ? 'active' : ''}`} aria-hidden="true">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="mirrored"
          style={{ display: mediaActive === 'video' ? 'block' : 'none' }}
        />
        <img
          ref={photoRef}
          alt="Ảnh chân dung mapping"
          style={{ display: mediaActive === 'photo' ? 'block' : 'none' }}
        />
      </div>

      {/* WebGL Canvas */}
      <div ref={containerRef} className="atelier-webgl-container" />

      {/* Drag & Drop GLB Hint */}
      <div className={`atelier-drop-hint ${dropActive ? 'show' : ''}`}>
        Thả file tóc .GLB / .GLTF vào đây để nạp
      </div>

      {/* Toast */}
      <div className={`atelier-toast atelier-glass ${toast ? 'show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>

      {/* Top Bar */}
      <header className="atelier-topbar">
        <div className="atelier-brand-pill atelier-glass">
          <span className="atelier-brand-dot" aria-hidden="true" />
          <span className="atelier-brand-name">ATELIER HAIR</span>
        </div>

        <nav className="atelier-mode-pills atelier-glass" aria-label="Chế độ hoạt động">
          {(
            [
              { id: 'studio', label: 'Studio 3D' },
              { id: 'mapping', label: 'Mapping Ảnh / Cam' },
              { id: 'glb', label: 'Nạp .GLB' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => switchMode(m.id)}
              className={`atelier-mode-btn ${appMode === m.id ? 'active' : ''}`}
            >
              {m.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className={`atelier-drawer-toggle atelier-glass ${drawerOpen ? 'active' : ''}`}
        >
          {drawerOpen ? 'Đóng' : 'Điều khiển'}
        </button>
      </header>

      {/* Right Control Drawer */}
      <aside className={`atelier-drawer atelier-glass ${drawerOpen ? 'open' : ''}`} aria-label="Bảng điều khiển tóc 3D">
        {/* Contextual: Mapping */}
        {appMode === 'mapping' && (
          <section className="atelier-section">
            <div className="atelier-section-title">
              <span>Mapping Ảnh / Camera</span>
              <span className="mono">{mpBadge}</span>
            </div>
            <div className="atelier-grid-2">
              <button type="button" onClick={handleStartCamera} className="atelier-btn-primary">
                Bật Camera
              </button>
              <label
                className="atelier-btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                Tải ảnh mặt
                <input type="file" accept="image/*" onChange={handleFacePhoto} className="hidden" />
              </label>
            </div>
            {mediaActive !== 'none' && (
              <button type="button" onClick={stopMedia} className="atelier-btn-secondary">
                Tắt Camera / Ảnh
              </button>
            )}
            <div className={`atelier-status-note ${mpStatus.kind}`}>{mpStatus.text}</div>
            <div className="atelier-slider-row">
              <div className="atelier-slider-label">
                <span>Tỉ lệ</span>
                <span>{mapCfg.scale.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.55"
                max="1.65"
                step="0.01"
                value={mapCfg.scale}
                onChange={(e) => setMapCfg((c) => ({ ...c, scale: Number(e.target.value) }))}
              />
            </div>
            <div className="atelier-slider-row">
              <div className="atelier-slider-label">
                <span>Cao / Thấp</span>
                <span>{mapCfg.y.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="-0.12"
                max="0.12"
                step="0.002"
                value={mapCfg.y}
                onChange={(e) => setMapCfg((c) => ({ ...c, y: Number(e.target.value) }))}
              />
            </div>
            <div className="atelier-slider-row">
              <div className="atelier-slider-label">
                <span>Trước / Sau</span>
                <span>{mapCfg.z.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="-0.16"
                max="0.16"
                step="0.003"
                value={mapCfg.z}
                onChange={(e) => setMapCfg((c) => ({ ...c, z: Number(e.target.value) }))}
              />
            </div>
            <div className="atelier-slider-row">
              <div className="atelier-slider-label">
                <span>Lệch trái / phải</span>
                <span>{mapCfg.x.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="-0.12"
                max="0.12"
                step="0.002"
                value={mapCfg.x}
                onChange={(e) => setMapCfg((c) => ({ ...c, x: Number(e.target.value) }))}
              />
            </div>
          </section>
        )}

        {/* Contextual: GLB */}
        {appMode === 'glb' && (
          <section className="atelier-section">
            <div className="atelier-section-title">
              <span>Nạp Hair Cards (.GLB)</span>
              <span className="mono">{glbBadge}</span>
            </div>
            <label
              className="atelier-btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              Chọn file .GLB / .GLTF
              <input
                type="file"
                accept=".glb,.gltf"
                onChange={(e) => {
                  loadGlbFile(e.target.files?.[0])
                  e.target.value = ''
                }}
                className="hidden"
              />
            </label>
            <div className={`atelier-status-note ${glbStatus.kind}`}>{glbStatus.text}</div>
            <label className="atelier-check-row">
              <span>Áp Shader tóc Anisotropic</span>
              <input
                type="checkbox"
                checked={useGlbShader}
                onChange={(e) => setUseGlbShader(e.target.checked)}
              />
            </label>
            {hasGlb && (
              <button type="button" onClick={handleClearGlb} className="atelier-btn-secondary">
                Gỡ file .GLB
              </button>
            )}
          </section>
        )}

        {/* Hairstyles */}
        <section className="atelier-section">
          <div className="atelier-section-title">
            <span>Chọn kiểu tóc</span>
            <span className="mono">{cardCount} cards</span>
          </div>
          <div className="atelier-grid-2">
            {ATELIER_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setCurrentStyle(st.id)}
                className={`atelier-seg-btn ${currentStyle === st.id ? 'active' : ''}`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </section>

        {/* Color Palette */}
        <section className="atelier-section">
          <div className="atelier-section-title">
            <span>Màu nhuộm Salon</span>
            <span className="mono">{colorName}</span>
          </div>
          <div className="atelier-swatch-row">
            {SALON_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => {
                  setColorHex(c.hex)
                  setColorName(c.name)
                }}
                className={`atelier-swatch ${colorHex === c.hex ? 'active' : ''}`}
                style={{ background: c.gradient }}
                aria-label={c.name}
              />
            ))}
            <label className="atelier-swatch atelier-swatch-picker" title="Màu tùy chỉnh">
              <input
                type="color"
                value={colorHex}
                onChange={(e) => {
                  setColorHex(e.target.value)
                  setColorName(e.target.value.toUpperCase())
                }}
                aria-label="Chọn màu tóc tùy chỉnh"
              />
            </label>
          </div>
        </section>

        {/* Sliders */}
        <section className="atelier-section">
          <div className="atelier-section-title">
            <span>Tinh chỉnh sợi & ánh sáng</span>
          </div>
          <div className="atelier-slider-row">
            <div className="atelier-slider-label">
              <span>Độ bóng tơ</span>
              <span>{specScale.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="1.6"
              step="0.02"
              value={specScale}
              onChange={(e) => setSpecScale(Number(e.target.value))}
            />
          </div>
          <div className="atelier-slider-row">
            <div className="atelier-slider-label">
              <span>Độ dài ngọn</span>
              <span>{lengthScale.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.3"
              step="0.02"
              value={lengthScale}
              onChange={(e) => setLengthScale(Number(e.target.value))}
            />
          </div>
          <div className="atelier-slider-row">
            <div className="atelier-slider-label">
              <span>Độ phồng / dày</span>
              <span>{volumeScale.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.75"
              max="1.35"
              step="0.02"
              value={volumeScale}
              onChange={(e) => setVolumeScale(Number(e.target.value))}
            />
          </div>
          <div className="atelier-slider-row">
            <div className="atelier-slider-label">
              <span>Xoay ánh sáng</span>
              <span>{lightAngle}°</span>
            </div>
            <input
              type="range"
              min="-120"
              max="120"
              step="2"
              value={lightAngle}
              onChange={(e) => setLightAngle(Number(e.target.value))}
            />
          </div>
        </section>

        {/* Debug views & capture */}
        <section className="atelier-section">
          <div className="atelier-section-title">
            <span>Chế độ kiểm tra kỹ thuật</span>
          </div>
          <div className="atelier-grid-2">
            {(
              [
                { id: 'normal', label: 'Bình thường' },
                { id: 'cap', label: 'Chỉ Inner Cap' },
                { id: 'wireframe', label: 'Khung dây (Cards)' },
                { id: 'occluder', label: 'Head Occluder' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDebugView(d.id)}
                className={`atelier-seg-btn ${debugView === d.id ? 'active' : ''}`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={handleCapture} className="atelier-btn-primary">
            Chụp ảnh PNG
          </button>
        </section>

        <div className="atelier-stats-bar">
          <span>{fps} FPS</span>
          <span>{(trisCount / 1000).toFixed(1)}k tris</span>
        </div>
      </aside>

      {/* Bottom Camera Pills */}
      <div className="atelier-cam-bar-wrap">
        <nav className="atelier-cam-bar atelier-glass" aria-label="Góc nhìn Camera">
          {(Object.keys(CAM_PRESETS) as CamPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => goToPreset(key)}
              className={`atelier-cam-btn ${activeCam === key ? 'active' : ''}`}
            >
              {CAM_PRESETS[key].label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}

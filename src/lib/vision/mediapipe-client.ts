import {
  FaceLandmarker,
  FaceLandmarkerOptions,
  FaceLandmarkerResult,
  FilesetResolver,
} from '@mediapipe/tasks-vision'

const MEDIAPIPE_WASM_CDN =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
const FACE_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

export class MediaPipeClient {
  private landmarker: FaceLandmarker | null = null
  private imageLandmarker: FaceLandmarker | null = null
  private videoElement: HTMLVideoElement | null = null
  private canvasElement: HTMLCanvasElement | null = null
  private isInitialized = false
  private lastResult: FaceLandmarkerResult | null = null
  private resolution: { width: number; height: number } = { width: 640, height: 480 }

  constructor() {
    this.initialize = this.initialize.bind(this)
    this.processFrame = this.processFrame.bind(this)
  }

  async initialize(videoElement?: HTMLVideoElement, canvasElement?: HTMLCanvasElement) {
    if (videoElement) this.videoElement = videoElement
    if (canvasElement) this.canvasElement = canvasElement

    const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN)
    const options: FaceLandmarkerOptions = {
      baseOptions: {
        modelAssetPath: FACE_LANDMARKER_MODEL_URL,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numFaces: 1,
      minFaceDetectionConfidence: 0.5,
      minFacePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
      outputFacialTransformationMatrixes: true,
    }

    try {
      this.landmarker = await FaceLandmarker.createFromOptions(fileset, options)
    } catch {
      // Fallback to CPU delegate if GPU WebGL delegate is unavailable
      options.baseOptions!.delegate = 'CPU'
      this.landmarker = await FaceLandmarker.createFromOptions(fileset, options)
    }

    this.isInitialized = true
  }

  async initializeForImage() {
    if (this.imageLandmarker) return
    const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN)
    const options: FaceLandmarkerOptions = {
      baseOptions: {
        modelAssetPath: FACE_LANDMARKER_MODEL_URL,
        delegate: 'GPU',
      },
      runningMode: 'IMAGE',
      numFaces: 1,
      minFaceDetectionConfidence: 0.4,
      minFacePresenceConfidence: 0.4,
      outputFacialTransformationMatrixes: true,
    }
    try {
      this.imageLandmarker = await FaceLandmarker.createFromOptions(fileset, options)
    } catch {
      options.baseOptions!.delegate = 'CPU'
      this.imageLandmarker = await FaceLandmarker.createFromOptions(fileset, options)
    }
  }

  async detectImage(image: HTMLImageElement | HTMLCanvasElement): Promise<FaceLandmarkerResult | null> {
    await this.initializeForImage()
    if (!this.imageLandmarker) return null
    try {
      const result = this.imageLandmarker.detect(image)
      this.lastResult = result
      return result
    } catch (e) {
      console.error('MediaPipe image detection error:', e)
      return null
    }
  }

  async processFrame(): Promise<FaceLandmarkerResult | null> {
    if (!this.landmarker || !this.videoElement) {
      return null
    }
    if (this.videoElement.readyState < 2) {
      return null
    }

    const timestampMs = performance.now()

    try {
      this.lastResult = this.landmarker.detectForVideo(this.videoElement, timestampMs)
      return this.lastResult
    } catch (e) {
      console.error('MediaPipe processing error:', e)
      return null
    }
  }

  async captureAndProcess(): Promise<FaceLandmarkerResult | null> {
    if (!this.videoElement) return null

    const video = this.videoElement
    this.resolution = {
      width: video.videoWidth || this.resolution.width,
      height: video.videoHeight || this.resolution.height,
    }

    return this.processFrame()
  }

  getLastResult(): FaceLandmarkerResult | null {
    return this.lastResult
  }

  isReady(): boolean {
    return this.isInitialized && !!this.landmarker
  }

  dispose() {
    this.landmarker?.close()
    this.imageLandmarker?.close()
    this.landmarker = null
    this.imageLandmarker = null
    this.videoElement = null
    this.canvasElement = null
    this.lastResult = null
    this.isInitialized = false
  }
}

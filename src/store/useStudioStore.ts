import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { HairStyle } from '@/lib/data/hairstyles'
import type { HairColor } from '@/lib/data/colors'
import {
  FaceShape,
  TryOnAdjustments,
  SavedLook,
  DEFAULT_ADJUSTMENTS,
  SidePartConfig,
  DEFAULT_SIDE_PART_CONFIG,
} from '@/types'

interface StudioState {
  // Session
  originalImage: string | null // data URL
  styledImage: string | null // data URL
  isUploaded: boolean
  faceShape: FaceShape | null
  faceShapeConfidence: number
  metrics: {
    foreheadToJawRatio: number
  } | null
  cameraQuality: {
    centered: boolean
    straight: boolean
    goodLighting: boolean
    score: number
  } | null

  // Selections
  selectedStyle: HairStyle | null
  selectedColor: HairColor | null
  adjustments: TryOnAdjustments
  sidePartConfig: SidePartConfig
  renderMode: 'preview' | 'hd'
  studioSourceMode: '3d-turntable' | 'webcam' | 'photo'

  // UI
  showStyleDrawer: boolean
  comparing: boolean // before/after slider active
  hdLoading: boolean
  hdResult: string | null

  // Lookbook
  savedLooks: SavedLook[]

  // Actions
  setOriginalImage: (url: string | null) => void
  setStyledImage: (url: string | null) => void
  setIsUploaded: (uploaded: boolean) => void
  setFaceShape: (shape: FaceShape, confidence: number, ratio: number) => void
  setCameraQuality: (q: { centered: boolean; straight: boolean; goodLighting: boolean; score: number }) => void
  setSelectedStyle: (style: HairStyle | null) => void
  setSelectedColor: (color: HairColor | null) => void
  setAdjustments: (adj: Partial<TryOnAdjustments>) => void
  setSidePartConfig: (cfg: Partial<SidePartConfig>) => void
  setRenderMode: (mode: 'preview' | 'hd') => void
  setStudioSourceMode: (mode: '3d-turntable' | 'webcam' | 'photo') => void
  setShowStyleDrawer: (show: boolean) => void
  setComparing: (comparing: boolean) => void
  setHdLoading: (loading: boolean) => void
  setHdResult: (result: string | null) => void
  saveLook: (look: SavedLook) => void
  deleteLook: (id: string) => void
  reset: () => void
}

const STORAGE_KEY = 'aura-hair-studio'

export const useStudioStore = create<StudioState>()(
  persist(
    (set) => ({
      // Session
      originalImage: null,
      styledImage: null,
      isUploaded: false,
      faceShape: null,
      faceShapeConfidence: 0,
      metrics: null,
      cameraQuality: null,

      // Selections
      selectedStyle: null,
      selectedColor: null,
      adjustments: { ...DEFAULT_ADJUSTMENTS },
      sidePartConfig: { ...DEFAULT_SIDE_PART_CONFIG },
      renderMode: 'preview',
      studioSourceMode: '3d-turntable',

      // UI
      showStyleDrawer: true,
      comparing: false,
      hdLoading: false,
      hdResult: null,

      // Lookbook
      savedLooks: [],

      // Actions
      setOriginalImage: (originalImage) => set({ originalImage }),
      setStyledImage: (styledImage) => set({ styledImage }),
      setIsUploaded: (isUploaded) => set({ isUploaded }),
      setFaceShape: (faceShape, faceShapeConfidence, ratio) =>
        set({ faceShape, faceShapeConfidence, metrics: { foreheadToJawRatio: ratio } }),
      setCameraQuality: (cameraQuality) => set({ cameraQuality }),
      setSelectedStyle: (selectedStyle) => set({ selectedStyle }),
      setSelectedColor: (selectedColor) => set({ selectedColor }),
      setAdjustments: (adj) =>
        set((state) => ({ adjustments: { ...state.adjustments, ...adj } })),
      setSidePartConfig: (cfg) =>
        set((state) => ({ sidePartConfig: { ...state.sidePartConfig, ...cfg } })),
      setRenderMode: (renderMode) => set({ renderMode }),
      setStudioSourceMode: (studioSourceMode) => set({ studioSourceMode }),
      setShowStyleDrawer: (showStyleDrawer) => set({ showStyleDrawer }),
      setComparing: (comparing) => set({ comparing }),
      setHdLoading: (hdLoading) => set({ hdLoading }),
      setHdResult: (hdResult) => set({ hdResult }),
      saveLook: (look) =>
        set((state) => ({ savedLooks: [look, ...state.savedLooks] })),
      deleteLook: (id) =>
        set((state) => ({ savedLooks: state.savedLooks.filter((l) => l.id !== id) })),
      reset: () => {
        set({
          originalImage: null,
          styledImage: null,
          isUploaded: false,
          faceShape: null,
          faceShapeConfidence: 0,
          metrics: null,
          cameraQuality: null,
          selectedStyle: null,
          selectedColor: null,
          adjustments: { ...DEFAULT_ADJUSTMENTS },
          renderMode: 'preview',
          comparing: false,
          hdLoading: false,
          hdResult: null,
        })
      },
    }),
    {
      name: STORAGE_KEY,
    }
  )
)
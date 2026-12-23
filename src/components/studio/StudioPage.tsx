'use client'

import { useEffect, useRef } from 'react'
import { Camera, Upload, Rotate3d, Sparkles } from 'lucide-react'
import { useStudioStore } from '@/store/useStudioStore'
import { HAIR_STYLES } from '@/lib/data/hairstyles'
import TryOnCanvas from '@/components/studio/TryOnCanvas'
import BeforeAfterSlider from '@/components/studio/BeforeAfterSlider'
import StyleDrawer from '@/components/studio/StyleDrawer'

export default function StudioPage() {
  const {
    originalImage,
    styledImage,
    selectedStyle,
    selectedColor,
    adjustments,
    sidePartConfig,
    studioSourceMode,
    setOriginalImage,
    setIsUploaded,
    setSelectedStyle,
    setAdjustments,
    setSidePartConfig,
    setStudioSourceMode,
  } = useStudioStore()

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Default to Side Part 7/3 Classic on first visit
  useEffect(() => {
    if (!selectedStyle) {
      const sidePartDefault = HAIR_STYLES.find((s) => s.id === 'side-part-73')
      if (sidePartDefault) {
        setSelectedStyle(sidePartDefault)
      }
    }
  }, [selectedStyle, setSelectedStyle])

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setOriginalImage(reader.result)
        setIsUploaded(true)
        setStudioSourceMode('photo')
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-lux-gold tracking-tight">
            AuraHair AI — 3D Side Part Studio
          </h1>
          <p className="text-sm text-lux-muted mt-1">
            100% 3D Hair Mapping • Anisotropic Strand Shader • Real-time Face Tracking
          </p>
        </div>

        {/* Source Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStudioSourceMode('3d-turntable')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm transition-colors cursor-pointer ${
              studioSourceMode === '3d-turntable'
                ? 'bg-lux-gold text-lux-ink font-medium'
                : 'bg-lux-surface-elev text-foreground border border-lux-border hover:border-lux-gold'
            }`}
          >
            <Rotate3d className="w-4 h-4" />
            3D 360°
          </button>

          <button
            type="button"
            onClick={() => setStudioSourceMode('webcam')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm transition-colors cursor-pointer ${
              studioSourceMode === 'webcam'
                ? 'bg-lux-gold text-lux-ink font-medium'
                : 'bg-lux-surface-elev text-foreground border border-lux-border hover:border-lux-gold'
            }`}
          >
            <Camera className="w-4 h-4" />
            Live AR Camera
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm transition-colors cursor-pointer ${
              studioSourceMode === 'photo'
                ? 'bg-lux-gold text-lux-ink font-medium'
                : 'bg-lux-surface-elev text-foreground border border-lux-border hover:border-lux-gold'
            }`}
          >
            <Upload className="w-4 h-4" />
            Upload Photo
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 3D Viewport + Before/After + Style Drawer */}
        <div className="lg:col-span-8 space-y-6">
          <TryOnCanvas />

          {originalImage && styledImage && (
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-lux-muted">
                So sánh Before / After
              </p>
              <BeforeAfterSlider />
            </div>
          )}

          <StyleDrawer />
        </div>

        {/* Right: 3D Side Part Controls */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-lux-surface border border-lux-border rounded-2xl p-5 space-y-5">
            <div className="flex items-center gap-2 border-b border-lux-border pb-3">
              <Sparkles className="w-4 h-4 text-lux-gold" />
              <h2 className="text-lg font-serif text-lux-gold">
                Tùy chỉnh Side Part 3D
              </h2>
            </div>

            {/* Part Ratio */}
            <div className="space-y-2">
              <label className="text-xs text-lux-muted uppercase tracking-wider block">
                Tỷ lệ rẽ ngôi (Part Ratio)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['7/3', '6/4', '8/2'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setSidePartConfig({ partRatio: ratio })}
                    className={`py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                      sidePartConfig.partRatio === ratio
                        ? 'bg-lux-gold text-lux-ink border-lux-gold'
                        : 'bg-lux-surface-elev text-foreground border-lux-border hover:border-lux-muted'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            {/* Part Side */}
            <div className="space-y-2">
              <label className="text-xs text-lux-muted uppercase tracking-wider block">
                Hướng rẽ ngôi (Part Side)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSidePartConfig({ partSide: 'left' })}
                  className={`py-2 rounded-xl text-sm border transition-colors cursor-pointer ${
                    sidePartConfig.partSide === 'left'
                      ? 'bg-lux-gold text-lux-ink border-lux-gold font-medium'
                      : 'bg-lux-surface-elev text-foreground border-lux-border'
                  }`}
                >
                  Ngôi Trái
                </button>
                <button
                  type="button"
                  onClick={() => setSidePartConfig({ partSide: 'right' })}
                  className={`py-2 rounded-xl text-sm border transition-colors cursor-pointer ${
                    sidePartConfig.partSide === 'right'
                      ? 'bg-lux-gold text-lux-ink border-lux-gold font-medium'
                      : 'bg-lux-surface-elev text-foreground border-lux-border'
                  }`}
                >
                  Ngôi Phải
                </button>
              </div>
            </div>

            {/* Hair Realism Sliders */}
            <div className="space-y-3 pt-2 border-t border-lux-border">
              <SliderControl
                label="Độ phồng chân tóc (Volume)"
                value={adjustments.volumeOffset}
                min={0}
                max={1}
                step={0.02}
                onChange={(v) => setAdjustments({ volumeOffset: v })}
              />
              <SliderControl
                label="Độ bóng tự nhiên (Shine)"
                value={adjustments.shine}
                min={0}
                max={1}
                step={0.02}
                onChange={(v) => setAdjustments({ shine: v })}
              />
              <SliderControl
                label="Độ uốn rủ (Wave)"
                value={sidePartConfig.waveAmount}
                min={0}
                max={1}
                step={0.02}
                onChange={(v) => setSidePartConfig({ waveAmount: v })}
              />
              <SliderControl
                label="Tỉa gọn mai (Taper Fade)"
                value={sidePartConfig.fadeSides}
                min={0}
                max={1}
                step={0.02}
                onChange={(v) => setSidePartConfig({ fadeSides: v })}
              />
              <SliderControl
                label="Mật độ sợi 3D (Density)"
                value={sidePartConfig.strandDensity}
                min={0.35}
                max={1}
                step={0.05}
                onChange={(v) => setSidePartConfig({ strandDensity: v })}
              />
              <SliderControl
                label="Độ đậm màu (Color Intensity)"
                value={adjustments.colorIntensity}
                min={0.1}
                max={1}
                step={0.02}
                onChange={(v) => setAdjustments({ colorIntensity: v })}
              />
            </div>

            {/* 3D Fit & Position Mapping */}
            <div className="space-y-3 pt-2 border-t border-lux-border">
              <div className="flex items-center justify-between">
                <span className="text-xs text-lux-muted uppercase tracking-wider">
                  Tinh chỉnh 3D Mapping
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSidePartConfig({
                      offsetX: 0,
                      offsetY: 0,
                      offsetZ: 0,
                      scale: 1,
                    })
                  }
                  className="text-xs text-lux-gold hover:underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
              <SliderControl
                label="Kích thước (Scale)"
                value={sidePartConfig.scale}
                min={0.75}
                max={1.35}
                step={0.01}
                onChange={(v) => setSidePartConfig({ scale: v })}
              />
              <SliderControl
                label="Dịch ngang (Offset X)"
                value={sidePartConfig.offsetX}
                min={-0.25}
                max={0.25}
                step={0.005}
                onChange={(v) => setSidePartConfig({ offsetX: v })}
              />
              <SliderControl
                label="Dịch dọc (Offset Y)"
                value={sidePartConfig.offsetY}
                min={-0.25}
                max={0.25}
                step={0.005}
                onChange={(v) => setSidePartConfig({ offsetY: v })}
              />
            </div>

            {/* Active Summary */}
            <div className="p-3 rounded-xl bg-lux-surface-elev border border-lux-border text-xs text-lux-muted space-y-1">
              <p>
                Kiểu đang chọn:{' '}
                <span className="text-foreground font-medium">
                  {selectedStyle?.name || 'Side Part 7/3 Classic'}
                </span>
              </p>
              <p>
                Màu:{' '}
                <span className="text-foreground font-medium">
                  {selectedColor?.name || 'Natural Black'}
                </span>
              </p>
            </div>
          </div>
        </aside>
      </main>
    </div>
  )
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-lux-muted">{label}</span>
        <span className="text-foreground font-mono">{value.toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-[#c9a227] cursor-pointer"
      />
    </div>
  )
}

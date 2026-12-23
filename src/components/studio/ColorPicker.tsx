import { useState } from 'react'
import { useStudioStore } from '@/store/useStudioStore'
import { HAIR_COLORS } from '@/lib/data/colors'
import type { HairColor } from '@/lib/data/colors'

interface ColorSwatchProps {
  color: HairColor
  isSelected: boolean
  onSelect: (color: HairColor) => void
}

function ColorSwatch({ color, isSelected, onSelect }: ColorSwatchProps) {
  return (
    <button
      onClick={() => onSelect(color)}
      className={`group flex flex-col items-center gap-1.5 rounded-xl p-2 border transition-all duration-150 cursor-pointer ${
        isSelected
          ? 'border-lux-gold bg-lux-gold/5 text-lux-gold'
          : 'border-lux-border hover:border-lux-border-lighter hover:bg-lux-surface hover:text-lux-ink'
      }`}
    >
      <div
        className={`h-12 w-12 rounded-full relative` + ' inline-block'}
        style={{ backgroundColor: color.hex, width: '12px', height: '12px' }}
      />
      <span className="text-xs capitalize">{color.name}</span>
    </button>
  )
}

export default function ColorPicker() {
  const {
    selectedColor,
    setSelectedColor,
    adjustments,
    setAdjustments,
  } = useStudioStore()

  const [filter, setFilter] = useState<'All' | 'all' | 'natural' | 'fun'>('All')

  const colorPalette = HAIR_COLORS.filter((color) => {
    if (filter === 'All') return true
    if (filter === 'all') return true
    if (filter === 'natural') {
      return color.id === 'black' || color.id === 'natural-black'
    }
    if (filter === 'fun') {
      return ['rose-gold', 'copper-red', 'golden-blonde', 'smoky-purple'].includes(
        color.id
      )
    }
    return true
  })

  return (
    <div className="fixed inset-0 z-50 bg-lux-ink transform transition-transform duration-300 flex flex-col"
      style={{ right: '-100%' }}
    >
      <div className="p-6 border-b border-lux-border flex justify-between items-center">
        <h2 className="text-xl font-serif font-bold text-lux-gold">Color Studio</h2>
        <button
          onClick={() => {
            // Close the picker
            window.dispatchEvent(new Event('close-color-picker'))
          }}
          className="text-lux-muted hover:text-foreground"
        >
          ✕
        </button>
      </div>

      <div className="p-6 overflow-y-auto">
        <p className="text-lux-muted mb-6 text-sm">
          Fine-tune your hair color and finish.
        </p>

        {/* Color filters */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setFilter('All')}
            className={`px-3 py-1 rounded-full text-sm ${
              filter === 'All' ? 'bg-lux-gold text-lux-ink' : 'bg-lux-surface text-lux-muted border border-lux-border'
            }`}
          >
            All Colors
          </button>
          <button
            onClick={() => setFilter('natural')}
            className={`px-3 py-1 rounded-full text-sm ${
              filter === 'natural' ? 'bg-lux-gold text-lux-ink' : 'bg-lux-surface text-lux-muted border border-lux-border'
            }`}
          >
            Natural
          </button>
          <button
            onClick={() => setFilter('fun')}
            className={`px-3 py-1 rounded-full text-sm ${
              filter === 'fun' ? 'bg-lux-gold text-lux-ink' : 'bg-lux-surface text-lux-muted border border-lux-border'}
            }`}
          >
            Fun
          </button>
        </div>

        {/* Color swatches */}
        <div className="grid grid-cols-3 gap-3">
          {colorPalette.map((color) => (
            <ColorSwatch
              key={color.id}
              color={color}
              isSelected={selectedColor?.id === color.id}
              onSelect={setSelectedColor}
            />
          ))}
        </div>

        {/* Adjustment sliders */}
        <div className="mt-8 p-4 rounded-xl bg-lux-surface-elev border border-lux-border">
          <p className="text-xs text-lux-muted uppercase tracking-wider mb-3">Fine-Tune</p>

          {/* Color Intensity */}
          <div className="mb-3">
            <div className="flex justify-between text-xs text-lux-muted mb-1">
              <span>Color Intensity</span>
              <span className="text-lux-gold">{(adjustments.colorIntensity * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={adjustments.colorIntensity}
              onChange={(e) =>
                setAdjustments({ colorIntensity: parseFloat(e.target.value) })
              }
              className="w-full appearance-none rounded-full h-2 bg-lux-border cursor-pointer"
            />
          </div>

          {/* Shine/Gloss */}
          <div className="mb-3">
            <div className="flex justify-between text-xs text-lux-muted mb-1">
              <span>Shine & Gloss</span>
              <span className="text-lux-gold">{(adjustments.shine * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={adjustments.shine}
              onChange={(e) =>
                setAdjustments({ shine: parseFloat(e.target.value) })
              }
              className="w-full appearance-none rounded-full h-2 bg-lux-border cursor-pointer"
            />
          </div>

          {/* Volume/Fit Offset */}
          <div className="mb-3">
            <div className="flex justify-between text-xs text-lux-muted mb-1">
              <span>Hair Volume / Fit</span>
              <span className="text-lux-gold">{(adjustments.volumeOffset * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={adjustments.volumeOffset}
              onChange={(e) =>
                setAdjustments({ volumeOffset: parseFloat(e.target.value) })
              }
              className="w-full appearance-none rounded-full h-2 bg-lux-border cursor-pointer"
            />
          </div>

          {/* Fit Offset */}
          <div className="mb-3">
            <div className="flex justify-between text-xs text-lux-muted mb-1">
              <span>Fit Adjustment</span>
              <span className="text-lux-gold">{(adjustments.fitOffset * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={adjustments.fitOffset}
              onChange={(e) =>
                setAdjustments({ fitOffset: parseFloat(e.target.value) })
              }
              className="w-full appearance-none rounded-full h-2 bg-lux-border cursor-pointer"
            />
          </div>

          {/* Apply button */}
          <button
            onClick={() => {
              // Apply selected color and adjustments
              // This would typically trigger the try-on pipeline
              const color = colorPalette.find((c) => c.id === selectedColor?.id)
              if (color && selectedColor) {
                setSelectedColor(color)
              }
            }}
            className="w-full mt-4 py-2 rounded-full bg-lux-gold text-lux-ink text-sm font-medium hover:bg-lux-gold-hover transition-colors"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  )
}
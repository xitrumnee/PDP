'use client'

import { useState } from 'react'
import { useStudioStore } from '@/store/useStudioStore'
import { HAIR_STYLES } from '@/lib/data/hairstyles'
import { HAIR_COLORS } from '@/lib/data/colors'

export default function StyleDrawer() {
  const {
    selectedStyle,
    setSelectedStyle,
    selectedColor,
    setSelectedColor,
    setSidePartConfig,
  } = useStudioStore()

  const [category, setCategory] = useState<'All' | 'Men' | 'Women' | 'Unisex'>('All')

  const filteredStyles = HAIR_STYLES.filter((s) =>
    category === 'All' ? true : s.category === category
  )

  return (
    <div className="bg-lux-surface border border-lux-border rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-serif text-lux-gold">Kiểu tóc & Màu sắc</h3>
          <p className="text-xs text-lux-muted">
            Chọn kiểu Side Part 3D Mapping hoặc màu tóc tự nhiên
          </p>
        </div>

        <div className="flex gap-1.5">
          {(['All', 'Men', 'Women', 'Unisex'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-lux-gold text-lux-ink font-medium'
                  : 'bg-lux-surface-elev text-lux-muted hover:text-lux-ink border border-lux-border'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Hairstyles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto pr-1">
        {filteredStyles.map((style) => {
          const isSelected = selectedStyle?.id === style.id
          const is3DSidePart = style.id.startsWith('side-part-')
          return (
            <button
              key={style.id}
              type="button"
              onClick={() => {
                setSelectedStyle(style)
                if (style.id === 'side-part-73') setSidePartConfig({ partRatio: '7/3' })
                if (style.id === 'side-part-64') setSidePartConfig({ partRatio: '6/4' })
                if (style.id === 'side-part-82') setSidePartConfig({ partRatio: '8/2' })
              }}
              className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? 'border-lux-gold bg-lux-gold/10'
                  : 'border-lux-border bg-lux-surface-elev/60 hover:border-lux-muted'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-sm font-medium text-foreground truncate">
                  {style.name}
                </span>
                {is3DSidePart && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-lux-gold/20 text-lux-gold shrink-0">
                    3D
                  </span>
                )}
              </div>
              <p className="text-xs text-lux-muted line-clamp-2">{style.description}</p>
            </button>
          )
        })}
      </div>

      {/* Hair Color Swatches */}
      <div className="pt-3 border-t border-lux-border">
        <p className="text-xs text-lux-muted uppercase tracking-wider mb-2.5">
          Màu tóc (Hair Color)
        </p>
        <div className="flex flex-wrap gap-2">
          {HAIR_COLORS.slice(0, 10).map((color) => {
            const active = selectedColor?.id === color.id
            return (
              <button
                key={color.id}
                type="button"
                onClick={() => setSelectedColor(color)}
                title={color.name}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-full border text-xs transition-all cursor-pointer ${
                  active
                    ? 'border-lux-gold bg-lux-gold/15 text-lux-gold'
                    : 'border-lux-border bg-lux-surface-elev text-lux-muted hover:text-foreground'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                  style={{ backgroundColor: color.hex }}
                />
                <span>{color.name}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

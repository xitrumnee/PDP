'use client'

import { useRef, useState, useEffect } from 'react'
import { useStudioStore } from '@/store/useStudioStore'

export default function BeforeAfterSlider() {
  const {
    originalImage,
    styledImage,
    comparing,
    setComparing,
  } = useStudioStore()

  const [splitPosition, setSplitPosition] = useState(50)
  const [isDragging, setIsDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    e.preventDefault()
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percent = Math.max(0, Math.min(100, (x / rect.width) * 100))
    setSplitPosition(percent)
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = e.touches[0].clientX - rect.left
    const percent = Math.max(0, Math.min(100, (x / rect.width) * 100))
    setSplitPosition(percent)
  }

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => handleMouseMove(e as any)
    const onMouseUp = () => handleMouseUp()
    const onTouchMove = (e: TouchEvent) => handleTouchMove(e as any)
    const onTouchEnd = () => handleMouseUp()

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [isDragging])

  if (!originalImage || !styledImage) return null

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video rounded-2xl overflow-hidden bg-lux-surface border border-lux-border"
      onMouseDown={handleMouseDown}
      onTouchStart={(e) => handleMouseDown(e as any)}
    >
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={originalImage}
          alt="Before"
          className="w-full h-full object-cover"
          style={{
            clipPath: `inset(0 ${100 - splitPosition}% 0 0)`,
          }}
        />
      </div>

      <div className="absolute inset-0 overflow-hidden">
        <img
          src={styledImage}
          alt="After"
          className="w-full h-full object-cover"
          style={{
            clipPath: `inset(0 0 0 ${splitPosition}%)`,
          }}
        />
      </div>

      {/* Divider line */}
      <div
        className="absolute top-0 bottom-0 w-px bg-white shadow-lg pointer-events-none"
        style={{ left: `${splitPosition}%` }}
        aria-hidden="true"
      />

      {/* Handle */}
      <div
        className="absolute top-0 bottom-0 w-8 -translate-x-1/2 flex items-center justify-center pointer-events-none"
        style={{ left: `${splitPosition}%`, transform: `translateX(-50%)` }}
        aria-hidden="true"
      >
        <div className="w-1 h-16 bg-white rounded-full shadow-lg" />
      </div>

      {/* Labels */}
      <div className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-lux-surface-elev/80 border border-lux-border text-sm text-lux-muted">
        Before
      </div>
      <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-lux-surface-elev/80 border border-lux-border text-sm text-lux-muted">
        After
      </div>

      {/* Toggle button */}
      <button
        onClick={() => setComparing(!comparing)}
        className="absolute bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-full bg-lux-surface-elev/80 border border-lux-border text-sm text-lux-muted hover:text-foreground transition-colors"
      >
        {comparing ? 'Exit Compare' : 'Before / After'}
      </button>
    </div>
  )
}
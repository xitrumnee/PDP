'use client'

import { useStudioStore } from '@/store/useStudioStore'
import { cn } from '@/lib/utils'
import { Camera, Trash2 } from 'lucide-react'

export default function LookbookPage() {
  const { savedLooks, deleteLook } = useStudioStore()

  return (
    <main className="relative min-h-screen bg-lux-surface text-lux-ink">
      <div className="max-w-7xl mx-auto py-8 px-6">
        {/* Header */}
        <header className="mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif text-lux-gold">Your Lookbook</h1>
            <p className="text-lux-muted text-sm mt-1">
              {savedLooks.length} saved looks
            </p>
          </div>
        </header>

        {/* Empty state */}
        {savedLooks.length === 0 && (
          <div className="text-center py-20">
            <Camera className="w-12 h-12 mx-auto mb-4 text-lux-muted" />
            <p className="text-lux-muted">No saved looks yet.</p>
            <p className="text-lux-muted text-sm mt-1">
              Create one by scanning your face in the studio.
            </p>
          </div>
        )}

        {/* Grid of saved looks */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedLooks.map((look) => (
            <article
              key={look.id}
              className="group rounded-xl bg-lux-surface-elev border border-lux-border hover:border-lux-gold transition-colors cursor-pointer"
            >
              <div className="aspect-square bg-lux-surface flex items-center justify-center overflow-hidden">
                <img
                  src={look.imageDataUrl}
                  alt={look.hairstyleName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3">
                <h3 className="text-sm font-medium text-lux-ink truncate">
                  {look.hairstyleName}
                </h3>
                <p className="text-xs text-lux-muted mt-1 truncate">
                  {look.faceShape} • {look.colorName}
                </p>
              </div>
              <div className="px-3 pb-3 flex justify-between items-center">
                <span className="text-xs text-lux-muted">
                  {new Date(look.createdAt).toLocaleDateString()}
                </span>
                <button
                  onClick={() => deleteLook(look.id)}
                  className="text-lux-muted hover:text-foreground transition-colors"
                  aria-label={`Delete ${look.hairstyleName}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
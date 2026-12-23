import Link from 'next/link'
import { Camera, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function HomePage() {
  return (
    <main className="relative min-h-screen bg-lux-surface text-lux-ink">
      <div className="relative z-10 max-w-5xl mx-auto px-6 py-12 lg:py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Left: Hero */}
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lux-surface-elev border border-lux-border text-lux-gold text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
              100% On-device face scan. Photos processed privately, never sold.
            </div>

            <h1 className="text-4xl md:text-6xl font-serif text-lux-ink leading-tight">
              Your next hairstyle, <br />
              seen before you commit
            </h1>

            <p className="text-lux-muted text-lg max-w-lg">
              Scan your face with your camera, analyze your face shape, and
              visualize different hairstyles and colors before your next salon
              appointment. Instant AR preview or ultra-realistic AI render.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/studio"
                className="group relative px-8 py-4 bg-lux-gold text-lux-ink rounded-xl font-medium overflow-hidden hover:bg-lux-gold-hover transition-colors"
              >
                <span className="relative z-10">Start Studio</span>
                <span className="absolute inset-0 w-full h-full scale-0 group-hover:scale-100 opacity-20 bg-lux-ink transition-transform duration-300" />
              </Link>
              <Link
                href="/lookbook"
                className="px-8 py-4 rounded-xl border border-lux-border bg-transparent text-lux-ink font-medium hover:bg-lux-surface-elev transition-colors"
              >
                View Lookbook
              </Link>
            </div>
          </div>

          {/* Right: Visual preview placeholder */}
          <div className="relative h-80 md:h-96 rounded-2xl overflow-hidden border border-lux-border bg-lux-surface-elev">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="w-24 h-24 rounded-full bg-lux-gold/10 flex items-center justify-center mx-auto mb-4">
                  <Camera className="w-12 h-12 text-lux-gold" />
                </div>
                <p className="text-lux-muted text-sm">Live camera try-on</p>
              </div>
            </div>
          </div>
        </div>

        {/* Privacy badge + How it works */}
        <div className="mt-16 grid md:grid-cols-3 gap-8">
          <div className="p-6 rounded-2xl border border-lux-border bg-lux-surface-elev">
            <div className="w-10 h-10 rounded-full bg-lux-gold/10 flex items-center justify-center mb-4">
              <Camera className="w-6 h-6 text-lux-gold" />
            </div>
            <h3 className="text-lg font-medium text-lux-ink mb-2">Face Scan</h3>
            <p className="text-lux-muted text-sm">
              Real-time face landmark tracking and face shape detection
            </p>
          </div>
          <div className="p-6 rounded-2xl border border-lux-border bg-lux-surface-elev">
            <div className="w-10 h-10 rounded-full bg-lux-gold/10 flex items-center justify-center mb-4">
              <Upload className="w-6 h-6 text-lux-gold" />
            </div>
            <h3 className="text-lg font-medium text-lux-ink mb-2">Try Styles</h3>
            <p className="text-lux-muted text-sm">
              18+ hairstyles across Short, Medium, Long lengths and multiple textures
            </p>
          </div>
          <div className="p-6 rounded-2xl border border-lux-border bg-lux-surface-elev">
            <div className="w-10 h-10 rounded-full bg-lux-gold/10 flex items-center justify-center mb-4">
              <span className="text-lux-gold">💇‍♀️</span>
            </div>
            <h3 className="text-lg font-medium text-lux-ink mb-2">Save & Share</h3>
            <p className="text-lux-muted text-sm">
              Build your local lookbook and export stylist reference cards
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
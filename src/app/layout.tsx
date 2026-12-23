import type { Metadata } from 'next'
import './globals.css'

export const metadata = {
  title: 'AuraHair AI - Virtual Hair Try-On',
  description:
    'Realistic virtual hair try-on using AI and computer vision',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-full bg-lux-surface text-lux-ink">{children}</body>
    </html>
  )
}
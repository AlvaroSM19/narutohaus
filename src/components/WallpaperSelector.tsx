'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'

interface Wallpaper {
  id: string
  name: string
  preview: string
  file: string // preview (same base path; Next/Image will downscale)
  full: string // high-res original for background
}

// Removed 'default' gradient background. Only image wallpapers remain.
// NOTE: Para usar estos wallpapers, coloca las imágenes en /public/images/wallpapers/
// con los nombres: wallpaper{N}.webp (full) y wallpaper{N}-thumb.webp (thumbnail)
const wallpapers: Wallpaper[] = [
  { id: 'wp1', name: 'Wallpaper 1', preview: 'wp1', file: '/images/wallpapers/wallpaper1-thumb.webp', full: '/images/wallpapers/wallpaper1.webp' },
  { id: 'wp2', name: 'Wallpaper 2', preview: 'wp2', file: '/images/wallpapers/wallpaper2-thumb.webp', full: '/images/wallpapers/wallpaper2.webp' },
  { id: 'wp3', name: 'Wallpaper 3', preview: 'wp3', file: '/images/wallpapers/wallpaper3-thumb.webp', full: '/images/wallpapers/wallpaper3.webp' },
  { id: 'wp4', name: 'Wallpaper 4', preview: 'wp4', file: '/images/wallpapers/wallpaper4-thumb.webp', full: '/images/wallpapers/wallpaper4.webp' },
  { id: 'wp5', name: 'Wallpaper 5', preview: 'wp5', file: '/images/wallpapers/wallpaper5-thumb.webp', full: '/images/wallpapers/wallpaper5.webp' },
  { id: 'wp6', name: 'Wallpaper 6', preview: 'wp6', file: '/images/wallpapers/wallpaper6-thumb.webp', full: '/images/wallpapers/wallpaper6.webp' },
  { id: 'wp7', name: 'Wallpaper 7', preview: 'wp7', file: '/images/wallpapers/wallpaper7-thumb.webp', full: '/images/wallpapers/wallpaper7.webp' },
  { id: 'wp8', name: 'Wallpaper 8', preview: 'wp8', file: '/images/wallpapers/wallpaper8-thumb.webp', full: '/images/wallpapers/wallpaper8.webp' }
]

export default function WallpaperSelector() {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedWallpaper, setSelectedWallpaper] = useState<string>('')
  const [mounted, setMounted] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Mark as mounted to avoid SSR issues
  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    try {
      const stored = localStorage.getItem('wallpaper:selected')
      if (stored && wallpapers.some(w=>w.id===stored)) {
        setSelectedWallpaper(stored)
        applyWallpaper(stored)
        return
      }
    } catch {}
    // Fallback: first wallpaper (stable, no randomness)
    if (wallpapers[0]) {
      setSelectedWallpaper(wallpapers[0].id)
      applyWallpaper(wallpapers[0].id)
    }
  }, [mounted])

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  const applyWallpaper = (wallpaperId: string) => {
    const wallpaper = wallpapers.find(w => w.id === wallpaperId)
    if (!wallpaper) return
    const body = document.body
    const html = document.documentElement
    body.classList.add('has-custom-bg')
    html.classList.add('has-custom-bg')
    
    // Ensure a fixed full-screen background layer exists
    let bgLayer = document.getElementById('wallpaper-bg') as HTMLDivElement | null
    if (!bgLayer) {
      bgLayer = document.createElement('div')
      bgLayer.id = 'wallpaper-bg'
      bgLayer.className = 'fixed inset-0 pointer-events-none z-0'
      document.body.insertBefore(bgLayer, document.body.firstChild)
    }
    Object.assign(bgLayer.style, {
      backgroundImage: `url('${wallpaper.full || wallpaper.file}')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat'
    } as CSSStyleDeclaration)
    
    body.style.backgroundImage = `url('${wallpaper.full || wallpaper.file}')`
    body.style.backgroundSize = 'cover'
    body.style.backgroundPosition = 'center'
    body.style.backgroundRepeat = 'no-repeat'
    html.style.backgroundImage = `url('${wallpaper.full || wallpaper.file}')`
    html.style.backgroundSize = 'cover'
    html.style.backgroundPosition = 'center'
    html.style.backgroundRepeat = 'no-repeat'
    
    // Overlay for readability
    const existingOverlay = document.getElementById('wallpaper-overlay')
    if (!existingOverlay) {
      const overlayDiv = document.createElement('div')
      overlayDiv.id = 'wallpaper-overlay'
      overlayDiv.className = 'fixed inset-0 bg-gradient-to-b from-black/20 via-black/30 to-black/50 pointer-events-none z-0'
      body.insertBefore(overlayDiv, body.firstChild)
    }
  }

  const handleWallpaperChange = (wallpaperId: string) => {
    setSelectedWallpaper(wallpaperId)
    try { localStorage.setItem('wallpaper:selected', wallpaperId) } catch {}
    applyWallpaper(wallpaperId)
    setIsOpen(false)
  }

  if (!mounted) return null

  return (
    <div ref={containerRef} className="relative">
      {/* Botón del selector */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 py-2 bg-white/10 backdrop-blur-sm border border-white/20"
        title="Cambiar wallpaper"
        type="button"
      >
        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span className="hidden md:inline">Wallpaper</span>
        <svg className={`w-4 h-4 ml-1 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown - positioned absolutely within container */}
      {isOpen && (
        <div
          className="absolute top-full left-0 mt-2 bg-slate-900/95 backdrop-blur-md border border-white/20 rounded-lg shadow-xl overflow-hidden z-[9999]"
          style={{ width: 320, maxHeight: 400 }}
          role="menu"
          aria-label="Selector de wallpaper"
        >
          <div className="grid grid-cols-2 gap-2 p-2 max-h-80 overflow-y-auto">
            {wallpapers.map((wallpaper) => (
              <button
                key={wallpaper.id}
                onClick={() => handleWallpaperChange(wallpaper.id)}
                className={`relative aspect-[3/2] rounded-lg overflow-hidden border ${selectedWallpaper === wallpaper.id ? 'border-blue-400 ring-2 ring-blue-400/60' : 'border-white/20'} hover:brightness-110 transition`}
                role="menuitem"
                title={wallpaper.name}
              >
                <Image
                  src={wallpaper.file}
                  alt={wallpaper.name}
                  width={320}
                  height={214}
                  quality={35}
                  loading="lazy"
                  className="object-cover w-full h-full"
                  placeholder="blur"
                  blurDataURL="data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBAAAADQAgCdASoIAAgAAkA4JZQCdAD0P///8DAAD//wAA/v//AACgBwA="
                />
                <div className="absolute inset-0 bg-black/20" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

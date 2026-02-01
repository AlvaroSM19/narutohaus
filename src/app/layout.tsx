import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import WallpaperSelector from '@/components/WallpaperSelector'
import dynamic from 'next/dynamic'
import CookieNotice from '@/components/CookieNotice'
import MobileMenu from '@/components/MobileMenu'
import { SideRailAds } from '@/components/AdSense'
const LevelBadge = dynamic(() => import('@/components/LevelBadge'), { ssr: false });

const AuthNav = dynamic(() => import('@/components/AuthNav'), { ssr: false });

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-anime',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
  default: 'NarutoHaus – Naruto Mini Games & Quizzes',
  template: '%s | NarutoHaus'
  },
  description: 'Play unique Naruto inspired mini games: Memory Cards, Connections, Shinobi Wordle, Higher or Lower, Impostor and more. Train villages, clans, kekkei genkai, jutsu types & ninja ranks.',
  keywords: [
    'anime games', 'naruto games', 'naruto quiz', 'anime quiz', 'naruto wordle', 'anime wordle', 'memory game', 'higher or lower power level', 'naruto connections', 'shinobi quiz', 'kekkei genkai game', 'jutsu types', 'naruto', 'sasuke', 'sakura', 'kakashi'
  ],
  authors: [{ name: 'NarutoHaus Team' }],
  creator: 'NarutoHaus',
  publisher: 'NarutoHaus',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://narutohaus.com'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
  url: 'https://narutohaus.com',
  title: 'NarutoHaus – Naruto Mini Games & Quizzes',
    description: 'Practice villages, clans, kekkei genkai & jutsu types while playing fast anime mini games.',
  siteName: 'NarutoHaus',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
  alt: 'NarutoHaus – Naruto Mini Games & Quizzes',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
  title: 'NarutoHaus – Naruto Mini Games & Quizzes',
    description: 'Play interactive Naruto themed mini games: Wordle, Connections, Memory Cards & more.',
    images: ['/og-image.png'],
  creator: '@narutohaus',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code',
    yandex: 'your-yandex-verification-code',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        {/* Google AdSense */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5600773908261141"
          crossOrigin="anonymous"
        />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="alternate icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <meta name="theme-color" content="#ff6030" />
        <meta name="msapplication-TileColor" content="#ff6030" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({
          '@context':'https://schema.org',
          '@type':'WebSite',
          name:'NarutoHaus',
          url:'https://narutohaus.com',
          description:'Naruto inspired anime mini games: Wordle, Connections, Memory Cards, Higher or Lower, Impostor and more.',
          potentialAction:{
            '@type':'SearchAction',
            target:'https://narutohaus.com/characters?query={search_term_string}',
            'query-input':'required name=search_term_string'
          }
        })}} />
      </head>
  <body className={`${inter.variable} antialiased min-h-screen bg-black text-orange-100 relative overflow-x-hidden wallpaper-body`}>
        {/* Overlays decorativos que se mantienen siempre */}
  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(255,120,50,0.15),transparent_60%)] z-10 wallpaper-global-overlay"/>
  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_70%,rgba(255,80,30,0.12),transparent_55%)] z-10 wallpaper-global-overlay"/>
  <div className="relative flex min-h-screen flex-col z-20 wallpaper-content">
          <header className="sticky top-0 z-50 w-full border-b backdrop-blur supports-[backdrop-filter]:bg-background/60 relative overflow-hidden">
            {/* Naruto themed background */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#1a0a05] via-[#ff6030] to-[#ffa040] opacity-95 header-bg-overlay"></div>
            <div className="absolute inset-0 opacity-25 header-pattern-overlay" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='120' height='120' viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23ff4020' stroke-width='1' stroke-opacity='0.15'%3E%3Cpath d='M0 60h120M60 0v120'/%3E%3C/g%3E%3C/svg%3E")`
            }}></div>
            
            {/* Decorative patterns removed */}
            
            <div className="container flex h-14 items-center relative z-10">
              <div className="mr-4 hidden md:flex">
                <a className="mr-6 flex items-center space-x-2" href="/">
                  <span className="hidden font-extrabold sm:inline-block text-xl tracking-wide bg-gradient-to-r from-orange-300 via-yellow-200 to-orange-400 bg-clip-text text-transparent drop-shadow">
                    NARUTOHAUS
                  </span>
                </a>
                <nav className="flex items-center space-x-6 text-sm font-semibold tracking-wide">
                  <a
                    className="text-orange-100/80 hover:text-orange-50 transition-colors drop-shadow"
                    href="/"
                  >
                    GAMES
                  </a>
                  <a
                    className="text-orange-100/80 hover:text-orange-50 transition-colors drop-shadow"
                    href="/characters"
                  >
                    WIKI
                  </a>
                  <a
                    className="text-orange-100/80 hover:text-orange-50 transition-colors drop-shadow"
                    href="/logbook"
                  >
                    LOGBOOK
                  </a>
                  <a
                    className="text-orange-100/80 hover:text-orange-50 transition-colors drop-shadow"
                    href="/leaderboard"
                  >
                    LEADERBOARD
                  </a>
                </nav>
              </div>
              
              {/* Mobile Menu */}
              <MobileMenu />
              
              <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
                <div className="w-full flex-1 md:w-auto md:flex-none">
                  <a className="inline-flex items-center rounded-lg font-extrabold text-sm tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground py-2 px-4 bg-gradient-to-r from-orange-300 via-yellow-200 to-orange-400 bg-clip-text text-transparent md:hidden" href="/">
                    NARUTOHAUS
                  </a>
                </div>
                <nav className="flex items-center space-x-4">
                  <WallpaperSelector />
                  <LevelBadge />
                  <div className="hidden md:block"><AuthNav /></div>
                </nav>
              </div>
            </div>
          </header>
          
          <main className="flex-1">
            {children}
          </main>
          
          {/* Side Rail Ads - Deshabilitado temporalmente
          <SideRailAds />
          */}
          
          <footer className="w-full bg-black/80 border-t border-amber-900/30 py-10 mt-20" role="contentinfo">
            <div className="container mx-auto px-4 flex flex-col items-center gap-4">
              <nav aria-label="Legal Links" className="flex flex-wrap gap-6 justify-center mb-2">
                <a href="/privacy" className="text-xs text-amber-300/80 hover:text-amber-100 underline">Privacy Policy</a>
                <a href="/terms" className="text-xs text-amber-300/80 hover:text-amber-100 underline">Terms of Service</a>
              </nav>
              <div className="text-xs text-amber-300/60 text-center max-w-xl">
                This is a fan-made project and is not endorsed by One Piece, Toei Animation, Shueisha, or Eiichiro Oda. All trademarks and copyrights belong to their respective owners.
              </div>
            </div>
          </footer>
          <CookieNotice />
        </div>
      </body>
    </html>
  )
}

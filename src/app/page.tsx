import Link from 'next/link'
import Head from 'next/head'
import Image from 'next/image'
import fs from 'fs'
import path from 'path'

interface GameDef {
  id: string
  title: string
  description: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  players: string
  time: string
  status: 'available'
  href: string
  color: string
  glow: string
  token: string
}

const games: GameDef[] = [
  { id: 'higher-lower', title: 'HIGHER OR LOWER', description: 'Is the next ninja\'s power level higher or lower? Build an unstoppable streak.', difficulty: 'Medium', players: '', time: '', status: 'available', href: '/games/higher-lower', color: 'from-orange-500 to-amber-500', glow: '#ff9d3d', token: '#f97316' },
  { id: 'wordle', title: 'SHINOBI WORDLE', description: 'Guess the ninja name in 6 tries: only the top 100 most famous characters.', difficulty: 'Medium', players: '', time: '', status: 'available', href: '/games/wordle', color: 'from-amber-500 to-yellow-500', glow: '#ffc94d', token: '#d97706' },
  { id: 'connections', title: 'CONNECTIONS', description: 'Spot 4 hidden groups of 4 characters linked by village, clan or shared traits.', difficulty: 'Medium', players: '', time: '', status: 'available', href: '/games/connections', color: 'from-violet-700 to-fuchsia-600', glow: '#bb6dff', token: '#8b5cf6' },
  { id: 'quiz', title: 'QUIZ NINJA', description: 'Use the hints to identify the mystery ninja. Less hints = more points!', difficulty: 'Easy', players: '', time: '', status: 'available', href: '/games/quiz', color: 'from-pink-600 to-rose-500', glow: '#ff6fa5', token: '#ec4899' },
  { id: 'memory', title: 'MEMORY CARDS', description: 'Flip & memorize: find every matching pair of ninja characters.', difficulty: 'Easy', players: '', time: '', status: 'available', href: '/games/memory', color: 'from-purple-600 to-indigo-500', glow: '#a855f7', token: '#7c3aed' },
  { id: 'impostor', title: 'IMPOSTOR', description: 'Identify the odd ninja out – the one that breaks the hidden theme.', difficulty: 'Hard', players: '', time: '', status: 'available', href: '/games/impostor', color: 'from-red-900 to-red-700', glow: '#ff3d3d', token: '#dc2626' }
]

// Coming soon section removed per request

export default function HomePage() {
  // Auto-enable image cards: if /public/images/games/{id}.webp exists, render a full clickable image.
  // Drop-in more images in that folder to switch other games to the same method.
  const IMAGE_CARD_VERSIONS = new Map<string, string>()
  for (const id of games.map(g => g.id)) {
    const p = path.join(process.cwd(), 'public', 'images', 'games', `${id}.webp`)
    if (fs.existsSync(p)) {
      try {
        const stat = fs.statSync(p)
        // short, stable version from mtime to bust caches when file changes
        const v = Math.floor(stat.mtimeMs).toString(36)
        IMAGE_CARD_VERSIONS.set(id, v)
      } catch {
        IMAGE_CARD_VERSIONS.set(id, '1')
      }
    }
  }
  return (
    <>
      <Head>
        <title>NarutoHaus – Naruto Mini Games, Quiz & Wiki</title>
        <meta name="description" content="Play Naruto mini games, quizzes, and explore the ultimate Naruto Wiki. Test your knowledge, memory, and reflexes with unique fan-made games." />
        <meta name="keywords" content="Naruto, mini games, quiz, anime games, NarutoHaus, memory, village, clan, kekkei genkai, chakra, wiki" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          'name': 'NarutoHaus',
          'url': 'https://narutohaus.com',
          'description': 'Play Naruto mini games, quizzes, and explore the ultimate Naruto Wiki. Test your knowledge, memory, and reflexes with unique fan-made games.',
          'sameAs': []
        }) }} />
      </Head>

      <main className="min-h-screen relative text-amber-100 selection:bg-orange-400/20" role="main">
        {/* Naruto Konoha Background (hidden when custom wallpaper active) */}
        <div className="fixed inset-0 z-0 homepage-flag-bg">
          {/* Konoha leaf symbol base */}
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url('/images/konoha-symbol.svg')` }}
          />
          {/* Dark ninja theme gradient */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(10,5,2,0.94),rgba(40,20,10,0.88)_40%,rgba(255,100,30,0.10)_78%,rgba(255,140,60,0.05))]" />
          {/* Subtle scroll/map texture */}
          <div className="absolute inset-0 op-map-overlay mix-blend-soft-light" />
          <div className="absolute inset-0 bg-gradient-radial from-transparent via-transparent to-black/50" />
        </div>

        {/* Content with relative positioning & decorative rope divider at top (no text) */}
        <div className="relative z-10">
          {/* Games Section */}
          <section className="py-16 relative" aria-labelledby="games-heading">
            {/* Subtle layered chakra ornaments (purely decorative) */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -top-10 -left-10 w-72 h-72 opacity-[0.04] rotate-12 bg-[radial-gradient(circle_at_center,rgba(255,120,50,0.6),transparent_60%)] rounded-full" />
              <div className="absolute bottom-0 right-0 w-[38rem] h-[38rem] opacity-[0.05] -rotate-6 bg-[conic-gradient(from_45deg,rgba(255,100,30,0.4),transparent_55%)]" />
            </div>
            <div className="container mx-auto px-4">
              <h1 id="games-heading" className="sr-only">Naruto Mini Games</h1>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7 max-w-7xl mx-auto mb-16">
                {games.map(game => {
                  const isAvailable = game.status === 'available'
                  return (
                    <div
                      key={game.id}
                      style={{ ['--glow' as any]: game.glow }}
                      className={
                        `group relative onepiece-card onepiece-card--hover overflow-hidden transition-all duration-500 ${
                          isAvailable ? '' : 'opacity-60 grayscale-[8%]'
                        }`
                      }
                    >
                      {/* Subtle Konoha watermark */}
                      <div className="pointer-events-none absolute inset-0 opacity-[0.05] group-hover:opacity-10 transition-opacity duration-500 bg-[url('/images/konoha-symbol.svg')] bg-center bg-contain bg-no-repeat mix-blend-multiply" />
                      {/* Difficulty skull flags removed per request */}
          {IMAGE_CARD_VERSIONS.has(game.id) ? (
                        <Link
                          href={game.href}
                          aria-label={`Play ${game.title}`}
                          className="mt-2 relative z-10 block focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/90 rounded-2xl"
                        >
                          {/* Imagen completa sin recorte: usa dimensiones intrínsecas y escala responsiva */}
                          <Image
            src={`/images/games/${game.id}.webp?v=${IMAGE_CARD_VERSIONS.get(game.id)}`}
                            alt={`${game.title} — card image`}
                            width={1200}
                            height={740}
                            className="w-full h-auto rounded-2xl border border-amber-700/40 shadow-[0_8px_20px_rgba(0,0,0,0.35)] select-none object-contain"
                            priority={game.id === 'tapone'}
                          />
                        </Link>
                      ) : (
                        <>
                          <h3 className="onepiece-heading text-[1.45rem] md:text-[1.55rem] leading-none mb-3 tracking-wide drop-shadow-[0_0_4px_rgba(0,0,0,0.25)] group-hover:tracking-wider transition-all duration-500">{game.title}</h3>
                          <p className="text-sm leading-relaxed font-medium text-[#5c3b17] mb-6 group-hover:text-[#3b2816] transition-colors duration-400">
                            {game.description}
                          </p>
                          <div className="mt-auto relative z-10">
                            <Link href={game.href} className="relative w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg font-extrabold text-sm tracking-wide text-[#2d1a0b] bg-[linear-gradient(145deg,#f5ddaf,#ebca81)] hover:bg-[linear-gradient(145deg,#ffe8bd,#f2cf88)] border border-[#c9a227] shadow-[0_3px_8px_-2px_rgba(0,0,0,0.55),0_0_0_1px_rgba(201,162,39,0.45)] hover:shadow-[0_6px_16px_-4px_rgba(0,0,0,0.65),0_0_0_1px_rgba(233,192,69,0.6)] transition-all duration-400 overflow-hidden" aria-label={`Play ${game.title}`}>
                              <span className="absolute inset-0 opacity-0 group-hover:opacity-30 transition-opacity bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.85),transparent_65%)]" />
                              <span className="font-black">PLAY</span>
                            </Link>
                          </div>
                        </>
                      )}
                      {!isAvailable && (
                        <div className="absolute top-3 right-3 z-20">
                          <span className="onepiece-stamp" data-tone="red">SOON</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
              {/* Badges and trophy below games */}
              <div className="flex items-center gap-2 justify-center mt-8">
                <span role="img" aria-label="trophy" className="text-amber-400">🏆</span>
                <span className="text-amber-200/80">Endless Fun</span>
              </div>
            </div>
          </section>

          {/* Wiki Section – Naruto ninja theme */}
          <section className="py-20 bg-[#0a0604]/80 relative overflow-hidden before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_60%_30%,rgba(255,100,30,0.06),transparent_70%)] before:pointer-events-none" aria-labelledby="wiki-heading">
            <div className="container mx-auto px-4">
              <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
                {/* Copy */}
                <div className="relative text-center">
                  <h2 id="wiki-heading" className="text-3xl md:text-4xl font-extrabold mb-4 tracking-tight text-orange-100">
                    Naruto Wiki
                  </h2>
                  <p className="text-orange-200/80 leading-relaxed text-base md:text-lg mb-6 max-w-2xl mx-auto">
                    Browse a curated database of shinobi: villages, clans, kekkei genkai, jutsu types and origins. Built for clarity and speed.
                  </p>
                  <ul className="space-y-2 text-sm text-orange-300/70 mb-8 max-w-2xl mx-auto">
                    <li>• Combined filters across village, clan, kekkei genkai and rank.</li>
                    <li>• Instant search, clean layouts and mobile-first navigation.</li>
                    <li>• Data aligned with the games to practice and improve.</li>
                  </ul>
                  <Link href="/characters" className="inline-flex items-center justify-center px-8 py-3 rounded-lg font-semibold text-black bg-orange-400 hover:bg-orange-300 border border-orange-500/40 shadow transition">
                    <span role="img" aria-label="users" className="mr-2">👥</span>
                    Enter Wiki
                  </Link>
                </div>
                {/* Preview */}
                <div className="relative">
                  <div className="bg-[#120a06]/70 border border-orange-700/30 rounded-2xl p-8 backdrop-blur-sm shadow-2xl shadow-black/40 relative overflow-hidden">
                    {/* Feature chips – Naruto themed */}
                    <div className="grid grid-cols-3 gap-4 mb-6 text-center">
                      <div className="h-24 rounded-lg bg-orange-500/5 border border-orange-500/20 flex items-center justify-center text-orange-200 text-xs font-semibold tracking-wide">VILLAGES</div>
                      <div className="h-24 rounded-lg bg-orange-500/5 border border-orange-500/20 flex items-center justify-center text-orange-200 text-xs font-semibold tracking-wide">CLANS</div>
                      <div className="h-24 rounded-lg bg-orange-500/5 border border-orange-500/20 flex items-center justify-center text-orange-200 text-xs font-semibold tracking-wide">JUTSU</div>
                      <div className="h-24 rounded-lg bg-orange-500/5 border border-orange-500/20 flex items-center justify-center text-orange-200 text-xs font-semibold tracking-wide">KEKKEI GENKAI</div>
                      <div className="h-24 rounded-lg bg-orange-500/5 border border-orange-500/20 flex items-center justify-center text-orange-200 text-xs font-semibold tracking-wide">RANK</div>
                      <div className="h-24 rounded-lg bg-orange-500/5 border border-orange-500/20 flex items-center justify-center text-orange-200 text-xs font-semibold tracking-wide">ATTRIBUTES</div>
                    </div>
                    {/* Info text */}
                    <p className="text-orange-200/70 text-sm leading-relaxed text-center mb-4">
                      Every character card integrates with the game modes, so practice here translates into better scores.
                    </p>
                    <div className="flex flex-wrap gap-2 justify-center text-xs">
                      <div className="px-3 py-1.5 rounded-md bg-orange-500/10 border border-orange-500/20 text-orange-300">Search</div>
                      <div className="px-3 py-1.5 rounded-md bg-orange-500/10 border border-orange-500/20 text-orange-300">Villages</div>
                      <div className="px-3 py-1.5 rounded-md bg-orange-500/10 border border-orange-500/20 text-orange-300">Clans</div>
                    </div>
                    <div className="pointer-events-none absolute inset-0 opacity-[0.035] bg-[url('/images/konoha-symbol.svg')] bg-center bg-contain bg-no-repeat" />
                  </div>
                </div>
              </div>
            </div>
          </section>
          {/* Page content ends; footer is provided globally in layout.tsx */}
        </div>
      </main>
    </>
  )
}

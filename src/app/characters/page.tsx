"use client"

import { useState, useMemo, useEffect } from 'react'
import { Search, Filter, Users } from 'lucide-react'
import './styles.css'
import type { AnimeCharacter } from '../../lib/anime-data'
// Local lightweight power level formatter (avoid importing heavy dataset module)
function formatPowerLevel(level: number | null): string {
  if (level === null || level === 0) return 'Unknown'
  if (level >= 10) return 'Legendary'
  if (level >= 8) return 'Kage Level'
  if (level >= 6) return 'Elite Jōnin'
  if (level >= 4) return 'Jōnin Level'
  if (level >= 2) return 'Chūnin Level'
  return 'Genin Level'
}
import CharacterCard from '../../components/CharacterCard'

export default function CharactersPage() {
  // UI state
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedVillage, setSelectedVillage] = useState<string>('all')
  const [selectedClan, setSelectedClan] = useState<string>('all')
  const [showFilters, setShowFilters] = useState(false)
  const [sortBy, setSortBy] = useState<string>('name')
  const [visibleCount, setVisibleCount] = useState(60) // incremental rendering
  const [isLoading, setIsLoading] = useState(true)

  // Data state (loaded lazily to shrink initial JS bundle & speed first paint)
  const [characters, setCharacters] = useState<AnimeCharacter[] | null>(null)
  const [villages, setVillages] = useState<string[]>([])
  const [clans, setClans] = useState<string[]>([])

  // Lazy-load the heavy dataset after mount via dynamic import (code splitting)
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setIsLoading(true)
      const mod = await import('../../lib/anime-data')
      if (cancelled) return
      const all = mod.getAllCharacters()
      // Deduplicate just in case & freeze for safety
      const unique = Array.from(new Map(all.map(c => [c.id, c])).values())
      setCharacters(unique)
      setVillages(mod.getAllVillages())
      setClans(mod.getAllClans())
      setIsLoading(false)
    })()
    return () => { cancelled = true }
  }, [])

  const filteredCharacters = useMemo(() => {
    if (!characters) return []
    const query = searchQuery.toLowerCase().trim()
    let results = characters

    if (selectedVillage !== 'all') {
      results = results.filter(char => char.village === selectedVillage)
    }
    if (selectedClan !== 'all') {
      results = results.filter(char => char.clan === selectedClan)
    }
    if (query) {
      results = results
        .filter(char => {
          const name = char.name.toLowerCase()
          return name === query || name.startsWith(query) || name.includes(query)
        })
        .sort((a, b) => {
          const nameA = a.name.toLowerCase()
          const nameB = b.name.toLowerCase()
          if (nameA === query && nameB !== query) return -1
          if (nameB === query && nameA !== query) return 1
          if (nameA.startsWith(query) && !nameB.startsWith(query)) return -1
            if (nameB.startsWith(query) && nameA.startsWith(query)) return 1
          return nameA.localeCompare(nameB)
        })
    }
    if (!query || sortBy !== 'name') {
      results = [...results].sort((a, b) => {
        switch (sortBy) {
          case 'name':
            return a.name.toLowerCase().localeCompare(b.name.toLowerCase())
          case 'power':
            return (b.powerLevel || 0) - (a.powerLevel || 0)
          case 'village':
            return (a.village || '').localeCompare(b.village || '')
          default:
            return 0
        }
      })
    }
    return results
  }, [characters, searchQuery, selectedVillage, selectedClan, sortBy])

  const visibleCharacters = filteredCharacters.slice(0, visibleCount)

  return (
    <div className="min-h-screen relative text-slate-100">
      {/* Header */}
      <div className="sticky top-0 z-50 border-b border-slate-800 bg-[#0b1117]/90 backdrop-blur supports-[backdrop-filter]:bg-[#0b1117]/75 shadow-lg shadow-black/30">
        <div className="container mx-auto px-4 py-5">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 md:p-5 flex flex-col md:flex-row gap-4 items-stretch md:items-end md:justify-between relative overflow-visible">
            {/* Search */}
            <div className="flex-1 max-w-xl relative">
              <label className="block text-[10px] uppercase tracking-[0.25em] font-semibold text-slate-300 mb-1">Search</label>
              <Search className="pointer-events-none absolute left-3 top-9 md:top-9 text-amber-300/70 w-4 h-4" />
              <input
                type="text"
                placeholder="Character name..."
                value={searchQuery}
                onChange={(e: any) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#13232f] border border-amber-600/30 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-300/50 hover:bg-[#183042] shadow-inner"
              />
            </div>
            {/* Filters Toggle + Sort */}
            <div className="flex gap-4">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="self-end inline-flex items-center gap-2 px-3 py-2 rounded-md bg-[#13232f] border border-amber-600/30 text-slate-100 hover:bg-[#183042] focus:outline-none focus:ring-2 focus:ring-amber-300/40"
              >
                <Filter className="w-4 h-4" /> Filters
              </button>
              <div className="flex flex-col">
                <label className="block text-[10px] uppercase tracking-[0.25em] font-semibold text-slate-300 mb-1">Sort</label>
                <select
                  value={sortBy}
                  onChange={(e: any) => setSortBy(e.target.value)}
                  className="characters-select px-3 py-2 rounded-md bg-[#13232f] border border-amber-600/40 text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-300/50 focus:border-amber-300/60 hover:bg-[#183042]"
                >
                  <option value="name">Name A-Z</option>
                  <option value="power">Power Level (High to Low)</option>
                  <option value="village">Village</option>
                </select>
              </div>
            </div>
            {/* Character Count */}
            <div className="flex items-end gap-3 md:ml-auto md:text-right">
              <div className="flex flex-col items-start md:items-end">
                <span className="text-[10px] uppercase tracking-[0.25em] font-semibold text-slate-300 mb-1">Count</span>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#13232f] border border-amber-600/30 text-slate-100">
                  <Users className="w-4 h-4" /> {isLoading ? '...' : filteredCharacters.length}
                </div>
              </div>
            </div>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="mt-4 grid md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-amber-600/25 bg-[#13232f]/80 p-4">
                <label className="block text-[10px] uppercase tracking-[0.25em] font-semibold text-slate-300 mb-2">Village</label>
                <select
                  value={selectedVillage}
                  onChange={(e: any) => setSelectedVillage(e.target.value)}
          className="characters-select w-full px-3 py-2 rounded-md bg-[#0f1f2a] border border-amber-600/40 text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-300/50 focus:border-amber-300/60 hover:bg-[#152b38]"
                >
                  <option value="all">All Villages</option>
                  {villages.map(village => (
                    <option key={village} value={village}>{village}</option>
                  ))}
                </select>
              </div>
        <div className="rounded-xl border border-amber-600/25 bg-[#13232f]/80 p-4">
                <label className="block text-[10px] uppercase tracking-[0.25em] font-semibold text-slate-300 mb-2">Clan</label>
                <select
                  value={selectedClan}
                  onChange={(e: any) => setSelectedClan(e.target.value)}
          className="characters-select w-full px-3 py-2 rounded-md bg-[#0f1f2a] border border-amber-600/40 text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-300/50 focus:border-amber-300/60 hover:bg-[#152b38]"
                >
                  <option value="all">All Clans</option>
                  {clans.slice(0, 30).map(clan => (
                    <option key={clan} value={clan}>{clan}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Characters Grid */}
      <div className="container mx-auto px-4 py-8">
        {isLoading && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-pulse">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-80 rounded-xl bg-white/5 border border-white/10" />
            ))}
          </div>
        )}
        {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {visibleCharacters.map((character) => (
            <CharacterCard key={character.id} character={character} />
          ))}
        </div>
        )}

        {!isLoading && filteredCharacters.length > visibleCharacters.length && (
          <div className="flex justify-center mt-10">
            <button
              onClick={() => setVisibleCount(c => c + 60)}
              className="px-6 py-3 rounded-lg font-semibold bg-gradient-to-br from-amber-500 via-yellow-500 to-amber-600 text-black shadow shadow-black/40 hover:brightness-110"
            >
              Load more ({filteredCharacters.length - visibleCharacters.length} left)
            </button>
          </div>
        )}

        {!isLoading && filteredCharacters.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">�</div>
            <h3 className="text-xl font-bold text-amber-300 mb-2">No ninjas found</h3>
            <p className="text-amber-200/70">Try adjusting your search or filter criteria</p>
          </div>
        )}
      </div>
    </div>
  )
}

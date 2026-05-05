import React, { useMemo, useState, useRef, useEffect } from 'react'
import { FixedSizeGrid } from 'react-window'
import { Channel, useAppStore } from '../store/useAppStore'
import VodPlayer from '../components/Player/VodPlayer'
import VodDetailModal from '../components/VOD/VodDetailModal'
import SeriesModal from '../components/Series/SeriesModal'

const CARD_MIN_WIDTH = 150
const CARD_HEIGHT = 245

export default function VOD(): JSX.Element {
  const { channels, view, parentalPin, parentalUnlocked } = useAppStore()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [activeGenre, setActiveGenre] = useState<string | null>(null)
  const [playingChannel, setPlayingChannel] = useState<Channel | null>(null)
  const [selectedMovie, setSelectedMovie] = useState<Channel | null>(null)
  const [selectedSeries, setSelectedSeries] = useState<Channel | null>(null)
  const [pinInput, setPinInput] = useState('')
  const [showPinPrompt, setShowPinPrompt] = useState(false)
  const [pendingChannel, setPendingChannel] = useState<Channel | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const gridContainerRef = useRef<HTMLDivElement>(null)
  const [gridSize, setGridSize] = useState({ width: 800, height: 600 })

  useEffect(() => {
    const el = gridContainerRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      if (width > 0 && height > 0) setGridSize({ width, height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Reset genre filter when view changes
  useEffect(() => { setActiveGenre(null) }, [view])

  const vodType = view === 'movies' ? 'movie' : 'series'

  function handleSearch(val: string): void {
    setSearch(val)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setDebouncedSearch(val), 300)
  }

  const items = useMemo(() => {
    let base = channels.filter((c) => c.type === 'vod' && c.vodType === vodType)
    if (activeGenre) base = base.filter((c) => c.group === activeGenre)
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase()
      base = base.filter((c) => c.name.toLowerCase().includes(q))
    }
    return base
  }, [channels, vodType, debouncedSearch, activeGenre])

  const genres = useMemo(() => {
    const all = channels.filter((c) => c.type === 'vod' && c.vodType === vodType)
    const seen = new Set<string>()
    for (const c of all) seen.add(c.group)
    return Array.from(seen).sort()
  }, [channels, vodType])

  const ADULT_KEYWORDS = ['adult', 'xxx', '18+', 'x-rated', 'erotic', 'porn', 'sex']
  function isAdult(ch: Channel): boolean {
    return ADULT_KEYWORDS.some((k) => ch.group.toLowerCase().includes(k))
  }

  function handleCardClick(ch: Channel): void {
    if (parentalPin && isAdult(ch) && !parentalUnlocked) {
      setPendingChannel(ch)
      setPinInput('')
      setShowPinPrompt(true)
      return
    }
    openChannel(ch)
  }

  function openChannel(ch: Channel): void {
    if (ch.vodType === 'series') {
      setSelectedSeries(ch)
    } else {
      setSelectedMovie(ch)
    }
  }

  function handlePinSubmit(): void {
    if (pinInput === parentalPin) {
      useAppStore.getState().setParentalUnlocked(true)
      setShowPinPrompt(false)
      if (pendingChannel) openChannel(pendingChannel)
      setPendingChannel(null)
    } else {
      setPinInput('')
    }
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-4 px-6 py-3 flex-shrink-0 border-b border-netflix-border">
        <h2 className="text-lg font-bold text-white">
          {view === 'movies' ? 'Movies' : 'Series'}
          <span className="text-netflix-muted text-sm font-normal ml-2">{items.length.toLocaleString()} titles</span>
        </h2>
        <div className="relative ml-auto w-52">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-netflix-muted pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder={`Search ${view}...`}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-netflix-card border border-netflix-border text-netflix-text placeholder-netflix-muted focus:outline-none focus:border-netflix-red transition-colors text-sm"
          />
        </div>
      </div>

      {/* Genre filter chips */}
      {!debouncedSearch && genres.length > 1 && (
        <div className="flex gap-1.5 px-6 py-2 overflow-x-auto flex-shrink-0 border-b border-netflix-border" style={{ scrollbarWidth: 'none' }}>
          <button
            onClick={() => setActiveGenre(null)}
            className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${!activeGenre ? 'bg-netflix-red text-white' : 'bg-netflix-card text-netflix-muted hover:text-white'}`}
          >
            All
          </button>
          {genres.slice(0, 40).map((g) => (
            <button
              key={g}
              onClick={() => setActiveGenre(activeGenre === g ? null : g)}
              className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${activeGenre === g ? 'bg-netflix-red text-white' : 'bg-netflix-card text-netflix-muted hover:text-white'}`}
            >
              {g.length > 20 ? g.slice(0, 20) + '…' : g}
            </button>
          ))}
        </div>
      )}

      {/* Grid */}
      <div ref={gridContainerRef} className="flex-1 min-h-0 overflow-hidden">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-netflix-muted">
            <svg className="w-12 h-12 mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4" />
            </svg>
            <p className="text-sm">No {view} found</p>
          </div>
        ) : (() => {
          const { width, height } = gridSize
          const cols = Math.max(2, Math.floor(width / CARD_MIN_WIDTH))
          const colWidth = Math.floor(width / cols)
          const rows = Math.ceil(items.length / cols)
          return (
            <FixedSizeGrid
              height={height}
              width={width}
              columnCount={cols}
              columnWidth={colWidth}
              rowCount={rows}
              rowHeight={CARD_HEIGHT}
              overscanRowCount={3}
            >
              {({ rowIndex, columnIndex, style }) => {
                const idx = rowIndex * cols + columnIndex
                if (idx >= items.length) return null
                const ch = items[idx]
                return (
                  <div style={{ ...style, padding: 5 }}>
                    <VodCard
                      channel={ch}
                      onPlay={() => handleCardClick(ch)}
                      isAdult={isAdult(ch)}
                      locked={!!(parentalPin && isAdult(ch) && !parentalUnlocked)}
                      isSeries={ch.vodType === 'series'}
                    />
                  </div>
                )
              }}
            </FixedSizeGrid>
          )
        })()}
      </div>

      {/* Direct player (from series episode) */}
      {playingChannel && (
        <VodPlayer channel={playingChannel} onClose={() => setPlayingChannel(null)} />
      )}

      {/* Movie detail modal */}
      {selectedMovie && (
        <VodDetailModal channel={selectedMovie} onClose={() => setSelectedMovie(null)} />
      )}

      {/* Series modal */}
      {selectedSeries && (
        <SeriesModal series={selectedSeries} onClose={() => setSelectedSeries(null)} />
      )}

      {/* Parental PIN prompt */}
      {showPinPrompt && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center" onClick={() => setShowPinPrompt(false)}>
          <div className="bg-netflix-surface rounded-xl p-6 w-80 shadow-2xl border border-netflix-border" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-5 h-5 text-netflix-red" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <h3 className="text-white font-semibold">Parental Lock</h3>
            </div>
            <p className="text-netflix-muted text-sm mb-4">Enter your PIN to access this content.</p>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handlePinSubmit() }}
              maxLength={8}
              autoFocus
              placeholder="Enter PIN"
              className="w-full px-4 py-2 rounded-lg bg-netflix-card border border-netflix-border text-white text-center tracking-widest text-lg mb-4 focus:outline-none focus:border-netflix-red"
            />
            <div className="flex gap-2">
              <button onClick={() => setShowPinPrompt(false)} className="flex-1 py-2 rounded-lg border border-netflix-border text-netflix-muted hover:text-white transition-colors text-sm">Cancel</button>
              <button onClick={handlePinSubmit} className="flex-1 py-2 rounded-lg bg-netflix-red text-white hover:bg-red-700 transition-colors text-sm font-medium">Unlock</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function VodCard({ channel, onPlay, isAdult, locked, isSeries }: {
  channel: Channel
  onPlay: () => void
  isAdult: boolean
  locked: boolean
  isSeries: boolean
}): JSX.Element {
  const [imgError, setImgError] = useState(false)
  const hasPoster = channel.logo && !imgError && !locked

  return (
    <div
      onClick={onPlay}
      className="group cursor-pointer rounded-lg overflow-hidden relative h-full bg-netflix-card shadow-md hover:shadow-xl hover:scale-[1.03] hover:z-10 transition-all duration-200"
    >
      {/* Poster image — fills full card */}
      {hasPoster ? (
        <img
          src={channel.logo}
          alt={channel.name}
          className="absolute inset-0 w-full h-full object-cover"
          onError={() => setImgError(true)}
          loading="lazy"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-netflix-surface">
          {locked ? (
            <svg className="w-10 h-10 text-white/20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          ) : (
            <svg className="w-10 h-10 text-white/10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          )}
        </div>
      )}

      {/* Bottom gradient + title */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-10 pb-2 px-2">
        <p className="text-white text-[11px] font-medium leading-tight line-clamp-2">
          {locked ? '🔒 ' : ''}{channel.name}
        </p>
      </div>

      {/* Play overlay on hover */}
      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <div className="w-11 h-11 rounded-full bg-white/90 shadow-xl flex items-center justify-center">
          {isSeries ? (
            <svg className="w-5 h-5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-black ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
          )}
        </div>
      </div>

      {/* Top badges */}
      <div className="absolute top-2 left-2 right-2 flex justify-between items-start pointer-events-none">
        {isSeries ? (
          <span className="bg-netflix-red/90 backdrop-blur-sm text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide">
            Series
          </span>
        ) : <span />}
        <div className="flex gap-1">
          {isAdult && !locked && (
            <span className="bg-orange-600/90 backdrop-blur-sm text-white text-[9px] font-bold px-1.5 py-0.5 rounded">18+</span>
          )}
          {locked && (
            <span className="bg-black/70 backdrop-blur-sm text-white/80 text-[10px] px-1.5 py-0.5 rounded">🔒</span>
          )}
        </div>
      </div>
    </div>
  )
}

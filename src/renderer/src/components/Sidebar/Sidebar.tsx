import React, { useMemo, useState, useCallback, useRef, useEffect } from 'react'
import { FixedSizeList } from 'react-window'
import { Channel, useAppStore } from '../../store/useAppStore'
import ChannelItem from './ChannelItem'

interface Props {
  onChannelSelect: (ch: Channel) => void
}

const ITEM_HEIGHT = 52
const SIDEBAR_W = 256

export default function Sidebar({ onChannelSelect }: Props): JSX.Element {
  const { channels, favorites, view, watchHistory, clearHistory, setCurrentChannel } = useAppStore()
  const [tab, setTab] = useState<'all' | 'favorites' | 'history'>('all')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [activeGroup, setActiveGroup] = useState<string | null>(null)
  const [listHeight, setListHeight] = useState(400)
  const listContainerRef = useRef<HTMLDivElement>(null)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const el = listContainerRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const h = entries[0].contentRect.height
      if (h > 0) setListHeight(h)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  function handleSearchChange(val: string): void {
    setSearch(val)
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => setDebouncedSearch(val), 300)
  }

  useEffect(() => () => { if (debounceTimer.current) clearTimeout(debounceTimer.current) }, [])

  const liveChannels = useMemo(() => channels.filter((c) => c.type === 'live'), [channels])

  const groups = useMemo(() => {
    const seen = new Set<string>()
    for (const c of liveChannels) seen.add(c.group)
    return Array.from(seen).sort()
  }, [liveChannels])

  // History channels (resolved from channel list, preserving watch order)
  const historyChannels = useMemo(() => {
    return watchHistory
      .map((h) => {
        const found = channels.find((c) => c.id === h.channelId)
        return found ?? null
      })
      .filter((c): c is Channel => c !== null)
  }, [watchHistory, channels])

  const filtered = useMemo(() => {
    if (tab === 'history') return historyChannels
    let base = liveChannels
    if (tab === 'favorites') base = base.filter((c) => favorites.includes(c.id))
    if (activeGroup) base = base.filter((c) => c.group === activeGroup)
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase()
      base = base.filter((c) => c.name.toLowerCase().includes(q))
    }
    return base
  }, [liveChannels, tab, activeGroup, debouncedSearch, favorites, historyChannels])

  const Row = useCallback(
    ({ index, style }: { index: number; style: React.CSSProperties }) => (
      <div style={style}>
        <ChannelItem channel={filtered[index]} onSelect={onChannelSelect} />
      </div>
    ),
    [filtered, onChannelSelect]
  )

  if (view !== 'live') return <></>

  return (
    <div
      style={{ width: SIDEBAR_W, minWidth: SIDEBAR_W }}
      className="flex flex-col h-full flex-shrink-0 bg-netflix-surface border-r border-netflix-border overflow-hidden"
    >
      {/* Search */}
      <div className="relative px-3 pt-3 pb-2 flex-shrink-0">
        <svg className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-netflix-muted pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search channels..."
          className="w-full pl-9 pr-7 py-2 rounded-lg bg-netflix-card border border-netflix-border text-netflix-text placeholder-netflix-muted focus:outline-none focus:border-netflix-red transition-colors text-sm"
        />
        {search && (
          <button
            onClick={() => { setSearch(''); setDebouncedSearch('') }}
            className="absolute right-6 top-1/2 -translate-y-1/2 text-netflix-muted hover:text-white"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-netflix-border mx-3 flex-shrink-0">
        <button
          onClick={() => setTab('all')}
          className={`flex-1 py-2 text-xs font-medium transition-colors ${tab === 'all' ? 'text-white border-b-2 border-netflix-red' : 'text-netflix-muted hover:text-white'}`}
        >
          All
        </button>
        <button
          onClick={() => setTab('favorites')}
          className={`flex-1 py-2 text-xs font-medium transition-colors ${tab === 'favorites' ? 'text-white border-b-2 border-netflix-red' : 'text-netflix-muted hover:text-white'}`}
        >
          Fav{favorites.length > 0 ? ` (${favorites.length})` : ''}
        </button>
        <button
          onClick={() => setTab('history')}
          className={`flex-1 py-2 text-xs font-medium transition-colors ${tab === 'history' ? 'text-white border-b-2 border-netflix-red' : 'text-netflix-muted hover:text-white'}`}
        >
          History
        </button>
      </div>

      {/* History clear button */}
      {tab === 'history' && historyChannels.length > 0 && (
        <div className="flex items-center justify-between px-3 py-1 flex-shrink-0">
          <span className="text-[11px] text-netflix-muted">{historyChannels.length} channel{historyChannels.length !== 1 ? 's' : ''}</span>
          <button onClick={clearHistory} className="text-[11px] text-netflix-muted hover:text-red-400 transition-colors">Clear</button>
        </div>
      )}

      {/* Group filter chips */}
      {!debouncedSearch && tab === 'all' && groups.length > 1 && (
        <div className="flex gap-1.5 px-3 py-2 overflow-x-auto flex-shrink-0" style={{ scrollbarWidth: 'none' }}>
          <button
            onClick={() => setActiveGroup(null)}
            className={`flex-shrink-0 px-2.5 py-1 rounded-full text-xs transition-colors ${!activeGroup ? 'bg-netflix-red text-white' : 'bg-netflix-card text-netflix-muted hover:text-white'}`}
          >
            All
          </button>
          {groups.slice(0, 30).map((g) => (
            <button
              key={g}
              onClick={() => setActiveGroup(activeGroup === g ? null : g)}
              className={`flex-shrink-0 px-2.5 py-1 rounded-full text-xs transition-colors ${activeGroup === g ? 'bg-netflix-red text-white' : 'bg-netflix-card text-netflix-muted hover:text-white'}`}
            >
              {g.length > 14 ? g.slice(0, 14) + '…' : g}
            </button>
          ))}
        </div>
      )}

      {/* Result count */}
      {debouncedSearch && (
        <p className="text-[11px] text-netflix-muted px-4 py-1 flex-shrink-0">
          {filtered.length.toLocaleString()} result{filtered.length !== 1 ? 's' : ''}
        </p>
      )}

      {/* Channel list */}
      <div ref={listContainerRef} className="flex-1 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-24 text-netflix-muted text-xs gap-2 mt-4">
            <svg className="w-8 h-8 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {tab === 'favorites' ? 'No favorites yet' : tab === 'history' ? 'No watch history yet' : 'No channels found'}
          </div>
        ) : (
          <FixedSizeList
            height={listHeight}
            width={SIDEBAR_W}
            itemCount={filtered.length}
            itemSize={ITEM_HEIGHT}
            overscanCount={8}
          >
            {Row}
          </FixedSizeList>
        )}
      </div>
    </div>
  )
}

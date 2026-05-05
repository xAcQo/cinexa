import React, { useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'

const HOUR_WIDTH = 200
const CHANNEL_COL = 120
const ROW_HEIGHT = 52

function parseXmltvDate(d: string): number {
  const m = d.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/)
  if (!m) return 0
  return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`).getTime()
}

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function EPGGrid(): JSX.Element {
  const { channels, epgData, setEpgVisible, setCurrentChannel } = useAppStore()
  const liveChannels = channels.filter((c) => c.type === 'live' && epgData[c.tvgId])

  const nowMs = Date.now()
  const startMs = Math.floor(nowMs / 3600000) * 3600000 - 3600000
  const endMs = startMs + 6 * 3600000

  const hours = useMemo(() => {
    const h: number[] = []
    for (let t = startMs; t <= endMs; t += 3600000) h.push(t)
    return h
  }, [startMs, endMs])

  const totalWidth = CHANNEL_COL + ((endMs - startMs) / 3600000) * HOUR_WIDTH
  const nowX = CHANNEL_COL + ((nowMs - startMs) / 3600000) * HOUR_WIDTH

  return (
    <div className="absolute inset-0 z-30 bg-netflix-bg/95 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-netflix-border">
        <h2 className="text-white font-semibold">TV Guide</h2>
        <button
          onClick={() => setEpgVisible(false)}
          className="text-netflix-muted hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        <div style={{ width: totalWidth, minWidth: '100%', position: 'relative' }}>
          {/* Time header */}
          <div className="sticky top-0 z-10 flex bg-netflix-surface border-b border-netflix-border" style={{ height: 36 }}>
            <div style={{ width: CHANNEL_COL, flexShrink: 0 }} className="border-r border-netflix-border" />
            {hours.map((h) => (
              <div
                key={h}
                style={{ width: HOUR_WIDTH, flexShrink: 0 }}
                className="border-r border-netflix-border px-2 flex items-center"
              >
                <span className="text-netflix-muted text-xs">{formatTime(h)}</span>
              </div>
            ))}
          </div>

          {/* Now line */}
          <div
            className="absolute top-9 bottom-0 w-px bg-netflix-red z-10 pointer-events-none"
            style={{ left: nowX }}
          />

          {/* Rows */}
          {liveChannels.map((ch) => {
            const progs = epgData[ch.tvgId] ?? []
            const visible = progs.filter(
              (p) => parseXmltvDate(p.stop) > startMs && parseXmltvDate(p.start) < endMs
            )
            return (
              <div key={ch.id} className="flex border-b border-netflix-border" style={{ height: ROW_HEIGHT }}>
                {/* Channel name */}
                <div
                  className="sticky left-0 z-10 flex items-center gap-2 px-2 bg-netflix-surface border-r border-netflix-border cursor-pointer hover:bg-netflix-card transition-colors"
                  style={{ width: CHANNEL_COL, flexShrink: 0 }}
                  onClick={() => { setCurrentChannel(ch); setEpgVisible(false) }}
                >
                  {ch.logo && (
                    <img src={ch.logo} alt="" className="w-6 h-6 object-contain flex-shrink-0" />
                  )}
                  <span className="text-xs text-netflix-text truncate">{ch.name}</span>
                </div>

                {/* Programs */}
                <div className="relative flex-1" style={{ minWidth: ((endMs - startMs) / 3600000) * HOUR_WIDTH }}>
                  {visible.map((p, i) => {
                    const ps = Math.max(parseXmltvDate(p.start), startMs)
                    const pe = Math.min(parseXmltvDate(p.stop), endMs)
                    const left = ((ps - startMs) / 3600000) * HOUR_WIDTH
                    const width = Math.max(((pe - ps) / 3600000) * HOUR_WIDTH - 2, 2)
                    return (
                      <div
                        key={i}
                        className="absolute top-1 bottom-1 rounded px-2 flex items-center bg-netflix-card hover:bg-netflix-border cursor-pointer transition-colors overflow-hidden"
                        style={{ left, width }}
                      >
                        <span className="text-xs text-netflix-text truncate">{p.title}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

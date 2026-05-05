import React, { useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'

export default function EPGBar(): JSX.Element | null {
  const { currentChannel, epgData } = useAppStore()

  const programmes = useMemo(() => {
    if (!currentChannel?.tvgId) return null
    return epgData[currentChannel.tvgId] ?? null
  }, [currentChannel, epgData])

  const now = useMemo(() => {
    if (!programmes) return null
    const nowMs = Date.now()
    return programmes.find((p) => {
      const start = parseXmltvDate(p.start)
      const stop = parseXmltvDate(p.stop)
      return start <= nowMs && nowMs < stop
    }) ?? null
  }, [programmes])

  const next = useMemo(() => {
    if (!programmes || !now) return null
    const idx = programmes.indexOf(now)
    return idx >= 0 ? programmes[idx + 1] ?? null : null
  }, [programmes, now])

  if (!currentChannel || !now) return null

  return (
    <div className="flex items-center gap-4 px-4 py-2 bg-netflix-surface border-t border-netflix-border text-sm">
      <div className="flex items-center gap-2">
        <span className="text-netflix-red text-xs font-semibold uppercase tracking-wide">Now</span>
        <span className="text-white">{now.title}</span>
      </div>
      {next && (
        <>
          <span className="text-netflix-border">|</span>
          <div className="flex items-center gap-2">
            <span className="text-netflix-muted text-xs font-semibold uppercase tracking-wide">Next</span>
            <span className="text-netflix-muted">{next.title}</span>
          </div>
        </>
      )}
    </div>
  )
}

function parseXmltvDate(d: string): number {
  const m = d.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/)
  if (!m) return 0
  return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`).getTime()
}

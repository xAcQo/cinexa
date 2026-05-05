import React, { useState, useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'

interface Props {
  onClose: () => void
}

export default function ScheduleDialog({ onClose }: Props): JSX.Element {
  const { channels, schedules, addSchedule, removeSchedule } = useAppStore()
  const [search, setSearch] = useState('')
  const [selectedChannelId, setSelectedChannelId] = useState('')
  const [time, setTime] = useState('')
  const [label, setLabel] = useState('')

  const liveChannels = useMemo(() => channels.filter((c) => c.type === 'live'), [channels])

  const filtered = useMemo(() => {
    if (!search.trim()) return liveChannels.slice(0, 50)
    const q = search.toLowerCase()
    return liveChannels.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 50)
  }, [liveChannels, search])

  const selectedChannel = liveChannels.find((c) => c.id === selectedChannelId)

  function addNew(): void {
    if (!selectedChannelId || !time || !selectedChannel) return
    addSchedule({
      channelId: selectedChannelId,
      channelName: selectedChannel.name,
      channelLogo: selectedChannel.logo,
      channelUrl: selectedChannel.url,
      time,
      label: label.trim() || undefined
    })
    setSelectedChannelId('')
    setTime('')
    setLabel('')
    setSearch('')
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-netflix-surface rounded-2xl shadow-2xl border border-netflix-border overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-netflix-border">
          <div>
            <h2 className="text-white font-bold text-base">Channel Schedules</h2>
            <p className="text-netflix-muted text-xs mt-0.5">Auto-tune to a channel at a set time every day</p>
          </div>
          <button onClick={onClose} className="text-netflix-muted hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Add new schedule */}
          <div className="space-y-3 p-4 rounded-xl bg-netflix-card border border-netflix-border">
            <p className="text-xs font-semibold text-netflix-muted uppercase tracking-wide">Add Schedule</p>

            {/* Channel picker */}
            <div>
              <label className="block text-xs text-netflix-muted mb-1">Channel</label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search channel..."
                className="w-full px-3 py-2 rounded-lg bg-netflix-surface border border-netflix-border text-netflix-text placeholder-netflix-muted focus:outline-none focus:border-netflix-red transition-colors text-sm"
              />
              {search && (
                <div className="mt-1 max-h-40 overflow-y-auto rounded-lg border border-netflix-border bg-netflix-surface divide-y divide-netflix-border">
                  {filtered.length === 0 ? (
                    <p className="text-netflix-muted text-xs px-3 py-2">No channels found</p>
                  ) : filtered.map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => { setSelectedChannelId(ch.id); setSearch(ch.name) }}
                      className="w-full text-left px-3 py-2 text-sm text-netflix-text hover:bg-netflix-card transition-colors flex items-center gap-2"
                    >
                      {ch.logo && <img src={ch.logo} alt="" className="w-5 h-5 object-contain rounded flex-shrink-0" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />}
                      <span className="truncate">{ch.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-xs text-netflix-muted mb-1">Time</label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-netflix-surface border border-netflix-border text-netflix-text focus:outline-none focus:border-netflix-red transition-colors text-sm"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs text-netflix-muted mb-1">Label (optional)</label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Evening news"
                  className="w-full px-3 py-2 rounded-lg bg-netflix-surface border border-netflix-border text-netflix-text placeholder-netflix-muted focus:outline-none focus:border-netflix-red transition-colors text-sm"
                />
              </div>
            </div>

            <button
              onClick={addNew}
              disabled={!selectedChannelId || !time}
              className="w-full py-2 rounded-lg bg-netflix-red hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
            >
              Add Schedule
            </button>
          </div>

          {/* Existing schedules */}
          {schedules.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-netflix-muted uppercase tracking-wide">Active Schedules</p>
              {schedules
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((s, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-netflix-card border border-netflix-border">
                    {s.channelLogo && (
                      <img src={s.channelLogo} alt="" className="w-8 h-8 object-contain rounded flex-shrink-0" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">{s.channelName}</p>
                      {s.label && <p className="text-netflix-muted text-xs">{s.label}</p>}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-netflix-red font-mono text-sm font-bold">{s.time}</span>
                      <button
                        onClick={() => removeSchedule(s.channelId, s.time)}
                        className="text-netflix-muted hover:text-red-400 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {schedules.length === 0 && (
            <div className="flex flex-col items-center justify-center py-6 text-netflix-muted text-sm gap-2">
              <svg className="w-10 h-10 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              No schedules yet
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

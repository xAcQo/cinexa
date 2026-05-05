import React, { useEffect, useState } from 'react'
import { Channel, useAppStore } from '../../store/useAppStore'
import VodPlayer from '../Player/VodPlayer'

interface SeriesDetail {
  name: string
  cover: string
  plot?: string
  rating?: string
  genre?: string
  seasons: Array<{ seasonNumber: number; name: string; cover?: string }>
  episodes: Record<number, Array<{
    id: string
    title: string
    episodeNum: number
    season: number
    extension: string
    plot?: string
    duration?: string
    thumbnail?: string
  }>>
  baseUrl: string
  username: string
  password: string
}

interface Props {
  series: Channel
  onClose: () => void
}

export default function SeriesModal({ series, onClose }: Props): JSX.Element {
  const { playlist } = useAppStore()
  const [detail, setDetail] = useState<SeriesDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [activeSeason, setActiveSeason] = useState(1)
  const [playingEpisode, setPlayingEpisode] = useState<{ url: string; title: string; logo: string } | null>(null)

  useEffect(() => {
    if (!playlist?.url) return
    setLoading(true)
    setError(false)
    window.api.loadSeriesInfo(playlist.url, series.tvgId)
      .then((data) => {
        if (data) {
          setDetail(data as SeriesDetail)
          const firstSeason = (data as SeriesDetail).seasons[0]?.seasonNumber ?? 1
          setActiveSeason(firstSeason)
        } else {
          setError(true)
        }
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [series.tvgId, playlist?.url])

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => { if (e.key === 'Escape' && !playingEpisode) onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose, playingEpisode])

  function playEpisode(ep: { id: string; title: string; extension: string }): void {
    if (!detail) return
    const url = `${detail.baseUrl}/series/${detail.username}/${detail.password}/${ep.id}.${ep.extension}`
    setPlayingEpisode({ url, title: ep.title, logo: series.logo })
  }

  const episodes = (detail?.episodes[activeSeason] ?? []).sort((a, b) => a.episodeNum - b.episodeNum)
  const poster = detail?.cover ?? series.logo

  if (playingEpisode) {
    return (
      <VodPlayer
        channel={{ id: 'ep', name: playingEpisode.title, logo: playingEpisode.logo, group: '', url: playingEpisode.url, tvgId: '', type: 'vod', vodType: 'series' }}
        onClose={() => setPlayingEpisode(null)}
      />
    )
  }

  return (
    <div
      className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] rounded-2xl overflow-hidden shadow-2xl flex flex-col"
        style={{ background: '#141414' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Hero backdrop */}
        <div className="relative flex-shrink-0 h-56 overflow-hidden">
          {poster ? (
            <>
              <img
                src={poster}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
                style={{ filter: 'blur(20px)', transform: 'scale(1.12)' }}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/55 to-[#141414]" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-b from-[#1a1a2e] to-[#141414]" />
          )}

          <button
            onClick={onClose}
            className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white/70 hover:text-white hover:bg-black/80 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Info row */}
          <div className="absolute bottom-0 left-0 right-0 flex gap-4 px-6 pb-4 items-end z-10">
            {poster && (
              <div className="flex-shrink-0 w-24 rounded-xl overflow-hidden shadow-2xl border border-white/10" style={{ aspectRatio: '2/3' }}>
                <img src={poster} alt={detail?.name || series.name} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="flex-1 min-w-0 pb-0.5">
              <h2 className="text-xl font-bold text-white leading-tight truncate mb-1.5">
                {detail?.name || series.name}
              </h2>
              <div className="flex items-center gap-2.5 flex-wrap">
                {detail?.rating && parseFloat(detail.rating) > 0 && (
                  <span className="flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                    <span className="text-yellow-400 text-sm font-semibold">{parseFloat(detail.rating).toFixed(1)}</span>
                  </span>
                )}
                {detail?.genre && detail.genre.split(',').slice(0, 2).map(g => (
                  <span key={g} className="px-2 py-0.5 bg-white/10 border border-white/10 text-white/60 text-xs rounded-full">{g.trim()}</span>
                ))}
                <span className="text-white/40 text-xs">
                  {detail?.seasons.length ?? 0} season{(detail?.seasons.length ?? 0) !== 1 ? 's' : ''}
                </span>
              </div>
              {detail?.plot && (
                <p className="text-white/50 text-xs mt-1.5 line-clamp-2 leading-relaxed">{detail.plot}</p>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
          {loading && (
            <div className="flex-1 flex items-center justify-center gap-2 text-netflix-muted">
              <svg className="animate-spin w-6 h-6 text-netflix-red" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span className="text-sm">Loading episodes…</span>
            </div>
          )}

          {error && !loading && (
            <div className="flex-1 flex flex-col items-center justify-center text-white/30 gap-3">
              <svg className="w-10 h-10 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm">Could not load series info</p>
            </div>
          )}

          {detail && !loading && (
            <>
              {/* Season tabs */}
              {detail.seasons.length > 1 && (
                <div className="flex gap-1.5 px-6 pt-4 pb-3 overflow-x-auto flex-shrink-0 border-b border-white/8" style={{ scrollbarWidth: 'none' }}>
                  {detail.seasons.map((s) => (
                    <button
                      key={s.seasonNumber}
                      onClick={() => setActiveSeason(s.seasonNumber)}
                      className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        activeSeason === s.seasonNumber
                          ? 'bg-netflix-red text-white'
                          : 'bg-white/8 text-white/50 hover:text-white hover:bg-white/12'
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}

              {/* Episode list */}
              <div className="flex-1 overflow-y-auto px-4 py-3" style={{ scrollbarWidth: 'none' }}>
                {episodes.length === 0 ? (
                  <div className="flex items-center justify-center h-20 text-white/30 text-sm">
                    No episodes found for this season
                  </div>
                ) : (
                  <div className="space-y-1">
                    {episodes.map((ep) => (
                      <button
                        key={ep.id}
                        onClick={() => playEpisode(ep)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/6 transition-colors group text-left"
                      >
                        {/* Thumbnail */}
                        <div className="w-28 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-white/5 relative">
                          {ep.thumbnail ? (
                            <img
                              src={ep.thumbnail}
                              alt=""
                              className="w-full h-full object-cover"
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <svg className="w-6 h-6 text-white/15" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                            </div>
                          )}
                          {/* Hover play overlay on thumbnail */}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <div className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center">
                              <svg className="w-4 h-4 text-black ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                            </div>
                          </div>
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-2 mb-0.5">
                            <span className="text-white/30 text-xs tabular-nums w-5 flex-shrink-0">
                              {ep.episodeNum}
                            </span>
                            <span className="text-white/85 text-sm font-medium truncate group-hover:text-white transition-colors">
                              {ep.title}
                            </span>
                            {ep.duration && (
                              <span className="text-white/30 text-xs flex-shrink-0 ml-auto">{ep.duration}</span>
                            )}
                          </div>
                          {ep.plot && (
                            <p className="text-white/40 text-xs line-clamp-2 leading-relaxed ml-7">{ep.plot}</p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

import React, { useEffect, useRef, useState } from 'react'
import { Channel, useAppStore } from '../../store/useAppStore'
import VodPlayer from '../Player/VodPlayer'

interface VodInfo {
  name: string
  plot?: string
  cast?: string
  director?: string
  genre?: string
  releaseDate?: string
  rating?: string
  cover?: string
  duration?: string
}

interface Props {
  channel: Channel
  onClose: () => void
}

export default function VodDetailModal({ channel, onClose }: Props): JSX.Element {
  const { playlist } = useAppStore()
  const [info, setInfo] = useState<VodInfo | null>(null)
  const [infoLoading, setInfoLoading] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [imgBg, setImgBg] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!playlist?.url) { setInfoLoading(false); return }

    // Extract numeric stream ID from URL e.g. /movie/user/pass/12345.ts
    const match = channel.url.match(/\/(\d+)\.[a-z0-9]+(\?.*)?$/i)
    const vodId = match?.[1]

    if (!vodId) { setInfoLoading(false); return }

    window.api.loadVodInfo(playlist.url, vodId)
      .then((data) => {
        if (data) {
          setInfo(data as VodInfo)
          setImgBg(data.cover ?? channel.logo ?? null)
        } else {
          setImgBg(channel.logo ?? null)
        }
      })
      .catch(() => setImgBg(channel.logo ?? null))
      .finally(() => setInfoLoading(false))
  }, [channel, playlist?.url])

  // Close on Escape (unless player is open)
  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !playing) onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose, playing])

  if (playing) {
    return <VodPlayer channel={channel} onClose={() => setPlaying(false)} />
  }

  const poster = info?.cover ?? channel.logo
  const title = info?.name || channel.name
  const year = info?.releaseDate ? new Date(info.releaseDate).getFullYear() : null
  const rating = info?.rating ? parseFloat(info.rating) : null
  const genres = info?.genre
    ? info.genre.split(',').map(g => g.trim()).filter(Boolean).slice(0, 4)
    : [channel.group].filter(g => g && g !== 'General')

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[88vh] rounded-2xl overflow-hidden shadow-2xl flex flex-col"
        style={{ background: '#141414' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Hero backdrop */}
        <div className="relative flex-shrink-0 h-64 overflow-hidden">
          {imgBg ? (
            <>
              <img
                src={imgBg}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
                style={{ filter: 'blur(18px)', transform: 'scale(1.12)' }}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/50 to-[#141414]" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-b from-[#1a1a2e] to-[#141414]" />
          )}

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white/70 hover:text-white hover:bg-black/80 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Content on top of backdrop */}
          <div className="absolute bottom-0 left-0 right-0 flex gap-5 px-6 pb-4 items-end z-10">
            {poster && (
              <div
                className="flex-shrink-0 w-28 rounded-xl overflow-hidden shadow-2xl border border-white/10"
                style={{ aspectRatio: '2/3' }}
              >
                <img src={poster} alt={title} className="w-full h-full object-cover" />
              </div>
            )}

            <div className="flex-1 min-w-0 pb-1">
              <h1 className="text-xl font-bold text-white leading-tight mb-1.5">
                {title}
                {year && <span className="text-white/40 font-normal text-base ml-2">({year})</span>}
              </h1>

              <div className="flex items-center gap-2.5 flex-wrap">
                {rating !== null && rating > 0 && (
                  <span className="flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                    <span className="text-yellow-400 text-sm font-semibold">{rating.toFixed(1)}</span>
                  </span>
                )}
                {info?.duration && (
                  <span className="text-white/50 text-xs">{info.duration}</span>
                )}
                {genres.map(g => (
                  <span key={g} className="px-2 py-0.5 bg-white/10 border border-white/10 text-white/60 text-xs rounded-full">
                    {g}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
          style={{ scrollbarWidth: 'none' }}
        >
          {/* Play button */}
          <button
            onClick={() => setPlaying(true)}
            className="flex items-center gap-2.5 bg-white text-black px-7 py-2.5 rounded-lg font-bold text-sm hover:bg-gray-100 active:bg-gray-200 transition-colors"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
            Play
          </button>

          {/* Metadata */}
          {infoLoading ? (
            <div className="flex items-center gap-2 text-white/25 text-sm">
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Loading details…
            </div>
          ) : (
            <>
              {info?.plot && (
                <p className="text-white/65 text-sm leading-relaxed">{info.plot}</p>
              )}

              {(info?.director || info?.cast) && (
                <div className="space-y-2 pt-3 border-t border-white/8 text-sm">
                  {info?.director && (
                    <p>
                      <span className="text-white/35">Director </span>
                      <span className="text-white/75">{info.director}</span>
                    </p>
                  )}
                  {info?.cast && (
                    <p>
                      <span className="text-white/35">Cast </span>
                      <span className="text-white/65">{info.cast}</span>
                    </p>
                  )}
                </div>
              )}

              {!info?.plot && !info?.director && !info?.cast && (
                <p className="text-white/25 text-sm italic">No description available</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

import React, { useEffect, useRef, useState } from 'react'
import Hls from 'hls.js'
import { Channel } from '../../store/useAppStore'

interface Props {
  channel: Channel
  onClose: () => void
}

export default function VodPlayer({ channel, onClose }: Props): JSX.Element {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    setLoading(true)
    setError(false)
    if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null }

    const url = channel.url

    // VOD .ts/.mp4 play directly in Chromium — only use HLS for explicit .m3u8 URLs
    const isHlsUrl = /\.m3u8(\?|$)/i.test(url)
    const hlsUrl = isHlsUrl ? url : url.replace(/\.(ts)(\?.*)?$/i, '.m3u8$2')

    function tryDirect(): void {
      if (!video) return
      video.src = url
      video.load()
      video.play().catch(() => { setLoading(false); setError(true) })
    }

    if (!isHlsUrl && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: false })
      hlsRef.current = hls
      hls.loadSource(hlsUrl)
      hls.attachMedia(video)
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false)
        video.playbackRate = 1.0
        video.play().catch(() => {})
      })
      hls.on(Hls.Events.ERROR, (_e, d) => {
        if (d.fatal) {
          hls.destroy(); hlsRef.current = null
          tryDirect()
        }
      })
    } else {
      tryDirect()
    }

    return () => { hlsRef.current?.destroy() }
  }, [channel])

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-b from-black/90 to-transparent absolute top-0 inset-x-0 z-10 flex-shrink-0">
        {channel.logo && (
          <img src={channel.logo} alt="" className="w-7 h-7 object-contain rounded opacity-80" />
        )}
        <span className="text-white font-medium text-sm flex-1 truncate">{channel.name}</span>
        <button
          onClick={onClose}
          className="text-white/60 hover:text-white transition-colors flex items-center gap-1.5 text-sm bg-black/40 hover:bg-black/60 px-3 py-1.5 rounded-lg"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          Close
        </button>
      </div>

      <div className="flex-1 relative bg-black">
        <video
          ref={videoRef}
          className="w-full h-full object-contain"
          controls
          autoPlay
          onWaiting={() => setLoading(true)}
          onPlaying={() => { setLoading(false); setError(false) }}
          onCanPlay={() => setLoading(false)}
          onError={() => { setLoading(false); setError(true) }}
        />

        {loading && !error && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="flex flex-col items-center gap-3">
              <svg className="animate-spin w-10 h-10 text-white/40" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span className="text-white/30 text-xs">Loading stream…</span>
            </div>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white/50">
            <svg className="w-14 h-14 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm">Stream unavailable</p>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-netflix-red text-white text-sm font-medium hover:bg-red-700 transition-colors"
            >
              Go back
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

import React, { useEffect, useRef, useState } from 'react'
import Hls from 'hls.js'
import { useAppStore } from '../../store/useAppStore'
import PlayerControls from './PlayerControls'

export default function PlayerArea(): JSX.Element {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const recChunksRef = useRef<Blob[]>([])
  const { currentChannel, volume, setIsPlaying, aspectRatio, setAudioTracks, setActiveAudioTrack, activeAudioTrack } = useAppStore()
  const [showControls, setShowControls] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [bitrate, setBitrate] = useState<number | null>(null)
  const [recording, setRecording] = useState(false)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!currentChannel || !videoRef.current) return

    setError(null)
    setLoading(true)
    setAudioTracks([])
    setActiveAudioTrack(0)

    const video = videoRef.current

    if (hlsRef.current) {
      hlsRef.current.destroy()
      hlsRef.current = null
    }

    const url = currentChannel.url
    const hlsUrl = url.replace(/\.ts(\?.*)?$/, '.m3u8$1')

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 30,
      })
      hlsRef.current = hls

      hls.loadSource(hlsUrl)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        setLoading(false)
        video.playbackRate = 1.0
        video.play().catch(() => {})
        setIsPlaying(true)

        const tracks = data.audioTracks ?? hls.audioTracks
        if (tracks && tracks.length > 1) {
          setAudioTracks(tracks.map((t) => t.name || t.lang || `Track ${t.id}`))
        }
      })

      // Live bitrate from fragment load stats (feature 4)
      hls.on(Hls.Events.FRAG_LOADED, (_e, data) => {
        const { loaded, total } = data.frag.stats
        if (total > 0) {
          const durationMs = (data.frag.stats.loading.end ?? 0) - (data.frag.stats.loading.start ?? 0)
          if (durationMs > 0) {
            const kbps = Math.round((loaded * 8) / durationMs)
            setBitrate(kbps)
          }
        }
      })

      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          hls.destroy()
          hlsRef.current = null
          tryDirectPlay(video, url)
        }
      })
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = hlsUrl
      video.play().then(() => { setLoading(false); setIsPlaying(true) }).catch(() => tryDirectPlay(video, url))
    } else {
      tryDirectPlay(video, url)
    }

    window.api.storeSet('lastChannelId', currentChannel.id)
    window.api.storeSet('lastChannelUrl', currentChannel.url)
  }, [currentChannel])

  // Switch audio track when activeAudioTrack changes
  useEffect(() => {
    if (hlsRef.current) {
      hlsRef.current.audioTrack = activeAudioTrack
    }
  }, [activeAudioTrack])

  function tryDirectPlay(video: HTMLVideoElement, url: string): void {
    video.src = url
    video.play()
      .then(() => { setLoading(false); setIsPlaying(true) })
      .catch(() => {
        setLoading(false)
        setError('Stream unavailable. Try another channel.')
      })
  }

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume / 100
    }
    window.api.storeSet('volume', volume)
  }, [volume])

  // Stream recording via MediaRecorder (feature 3)
  function startRecording(): void {
    const video = videoRef.current
    if (!video || recording) return
    try {
      const stream = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.()
      if (!stream) return
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9,opus' })
      recChunksRef.current = []
      recorder.ondataavailable = (e) => { if (e.data.size > 0) recChunksRef.current.push(e.data) }
      recorder.onstop = () => {
        const blob = new Blob(recChunksRef.current, { type: 'video/webm' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        const name = currentChannel?.name?.replace(/[^a-z0-9]/gi, '_') ?? 'recording'
        a.href = url
        a.download = `${name}_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`
        a.click()
        URL.revokeObjectURL(url)
      }
      recorder.start(1000)
      recorderRef.current = recorder
      setRecording(true)
    } catch { /* MediaRecorder not supported */ }
  }

  function stopRecording(): void {
    recorderRef.current?.stop()
    recorderRef.current = null
    setRecording(false)
  }

  function handleMouseMove(): void {
    setShowControls(true)
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    hideTimerRef.current = setTimeout(() => setShowControls(false), 3000)
  }

  if (!currentChannel) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-black text-netflix-muted select-none">
        <svg className="w-16 h-16 mb-4 opacity-20" fill="currentColor" viewBox="0 0 24 24">
          <path d="M21 3H3a2 2 0 00-2 2v12a2 2 0 002 2h5v2h8v-2h5a2 2 0 002-2V5a2 2 0 00-2-2zm0 14H3V5h18v12z" />
        </svg>
        <p className="text-sm opacity-50">Select a channel to start watching</p>
      </div>
    )
  }

  const objectFit = aspectRatio === 'contain' ? 'object-contain' : aspectRatio === 'cover' ? 'object-cover' : 'object-fill'

  return (
    <div
      className="flex-1 relative bg-black overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setShowControls(false)}
    >
      <video
        ref={videoRef}
        className={`w-full h-full ${objectFit}`}
        autoPlay
        playsInline
        onWaiting={() => setLoading(true)}
        onPlaying={() => { setLoading(false); setError(null) }}
        onError={() => { setLoading(false); setError('Stream unavailable.') }}
      />

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <svg className="animate-spin w-10 h-10 text-white/40" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white/60">
          <svg className="w-10 h-10 mb-3 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Recording badge */}
      {recording && (
        <div className="absolute top-4 right-4 z-30 flex items-center gap-1.5 bg-red-600/90 text-white text-xs font-bold px-3 py-1.5 rounded-full">
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          REC
        </div>
      )}

      {/* Channel badge + bitrate */}
      <div className={`absolute top-4 left-4 z-20 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
        <div className="flex items-center gap-2 bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2">
          {currentChannel.logo && (
            <img src={currentChannel.logo} alt="" className="w-6 h-6 object-contain" />
          )}
          <span className="text-white text-sm font-medium">{currentChannel.name}</span>
          {bitrate !== null && (
            <span className="text-white/50 text-xs ml-1">
              {bitrate >= 1000 ? `${(bitrate / 1000).toFixed(1)} Mbps` : `${bitrate} Kbps`}
            </span>
          )}
        </div>
      </div>

      {/* Controls overlay */}
      <div className={`absolute inset-x-0 bottom-0 z-20 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
        <PlayerControls videoRef={videoRef} recording={recording} onStartRecord={startRecording} onStopRecord={stopRecording} />
      </div>
    </div>
  )
}

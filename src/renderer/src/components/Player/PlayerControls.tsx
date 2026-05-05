import React, { useState } from 'react'
import { useAppStore } from '../../store/useAppStore'

interface Props {
  videoRef: React.RefObject<HTMLVideoElement>
  recording?: boolean
  onStartRecord?: () => void
  onStopRecord?: () => void
}

const ASPECT_ICONS: Record<string, JSX.Element> = {
  contain: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="6" width="18" height="12" rx="1" strokeWidth={2} />
      <rect x="6" y="9" width="12" height="6" rx="0.5" strokeWidth={1.5} />
    </svg>
  ),
  cover: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="6" width="18" height="12" rx="1" strokeWidth={2} />
      <path strokeLinecap="round" strokeWidth={1.5} d="M3 6h18v12H3z" />
    </svg>
  ),
  fill: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="3" width="18" height="18" rx="1" strokeWidth={2} />
      <path strokeLinecap="round" strokeWidth={1.5} d="M3 3h18v18H3z" />
    </svg>
  )
}

const SLEEP_OPTIONS = [15, 30, 45, 60, 90, 120]

export default function PlayerControls({ videoRef, recording, onStartRecord, onStopRecord }: Props): JSX.Element {
  const {
    isPlaying, setIsPlaying,
    volume, setVolume,
    channels, currentChannel, setCurrentChannel,
    setEpgVisible, epgVisible,
    aspectRatio, setAspectRatio,
    audioTracks, activeAudioTrack, setActiveAudioTrack,
    sleepTimerEnd, setSleepTimerEnd
  } = useAppStore()

  const [showAudioMenu, setShowAudioMenu] = useState(false)
  const [showSleepMenu, setShowSleepMenu] = useState(false)

  const liveChannels = channels.filter((c) => c.type === 'live')
  const currentIndex = liveChannels.findIndex((c) => c.id === currentChannel?.id)

  function togglePlay(): void {
    const video = videoRef.current
    if (!video) return
    if (video.paused) { video.play(); setIsPlaying(true) }
    else { video.pause(); setIsPlaying(false) }
  }

  function prevChannel(): void {
    if (currentIndex > 0) setCurrentChannel(liveChannels[currentIndex - 1])
  }

  function nextChannel(): void {
    if (currentIndex < liveChannels.length - 1) setCurrentChannel(liveChannels[currentIndex + 1])
  }

  function cycleAspect(): void {
    const order: Array<'contain' | 'cover' | 'fill'> = ['contain', 'cover', 'fill']
    const next = order[(order.indexOf(aspectRatio) + 1) % order.length]
    setAspectRatio(next)
  }

  function setSleepTimer(minutes: number): void {
    setSleepTimerEnd(Date.now() + minutes * 60 * 1000)
    setShowSleepMenu(false)
  }

  function cancelSleep(): void {
    setSleepTimerEnd(null)
    setShowSleepMenu(false)
  }

  const sleepMinutesLeft = sleepTimerEnd
    ? Math.max(0, Math.ceil((sleepTimerEnd - Date.now()) / 60000))
    : null

  async function togglePiP(): Promise<void> {
    const video = videoRef.current
    if (!video) return
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture()
      } else {
        await video.requestPictureInPicture()
      }
    } catch { /* not supported */ }
  }

  return (
    <div className="bg-gradient-to-t from-black/90 to-transparent px-4 py-4">
      {/* Volume row */}
      <div className="flex items-center gap-3 mb-3">
        <button
          onClick={() => setVolume(volume === 0 ? 100 : 0)}
          className="text-white/80 hover:text-white transition-colors"
        >
          {volume === 0 ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M12 6v12m-3.536-9.536a5 5 0 000 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          )}
        </button>
        <input
          type="range" min={0} max={100} value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="w-28 accent-netflix-red cursor-pointer"
        />
        <span className="text-white/60 text-xs w-8">{volume}%</span>

        {/* Sleep timer indicator */}
        {sleepMinutesLeft !== null && (
          <span className="ml-2 text-orange-400 text-xs flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {sleepMinutesLeft}m
          </span>
        )}
      </div>

      {/* Main controls row */}
      <div className="flex items-center justify-between">
        {/* Left: prev/play/next */}
        <div className="flex items-center gap-4">
          <button onClick={prevChannel} disabled={currentIndex <= 0} className="text-white/80 hover:text-white disabled:opacity-30 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button onClick={togglePlay} className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-gray-200 transition-colors">
            {isPlaying ? (
              <svg className="w-5 h-5 text-black" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-black ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          <button onClick={nextChannel} disabled={currentIndex >= liveChannels.length - 1} className="text-white/80 hover:text-white disabled:opacity-30 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Right: extra controls */}
        <div className="flex items-center gap-2 relative">
          {/* Audio track picker */}
          {audioTracks.length > 1 && (
            <div className="relative">
              <button
                onClick={() => { setShowAudioMenu(!showAudioMenu); setShowSleepMenu(false) }}
                className="text-xs px-2.5 py-1 rounded-md border border-white/30 text-white/70 hover:text-white hover:border-white/60 transition-colors flex items-center gap-1"
                title="Audio tracks"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                </svg>
                {audioTracks[activeAudioTrack] ?? 'Audio'}
              </button>
              {showAudioMenu && (
                <div className="absolute bottom-full mb-2 right-0 bg-netflix-surface border border-netflix-border rounded-lg shadow-xl overflow-hidden min-w-36 z-30">
                  <p className="text-[10px] text-netflix-muted px-3 pt-2 pb-1 uppercase tracking-wide">Audio Track</p>
                  {audioTracks.map((track, i) => (
                    <button
                      key={i}
                      onClick={() => { setActiveAudioTrack(i); setShowAudioMenu(false) }}
                      className={`w-full text-left px-3 py-2 text-sm transition-colors ${i === activeAudioTrack ? 'text-netflix-red' : 'text-netflix-text hover:text-white hover:bg-netflix-card'}`}
                    >
                      {i === activeAudioTrack && '✓ '}{track}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Aspect ratio */}
          <button
            onClick={cycleAspect}
            className="text-white/70 hover:text-white transition-colors"
            title={`Aspect: ${aspectRatio}`}
          >
            {ASPECT_ICONS[aspectRatio]}
          </button>

          {/* Sleep timer */}
          <div className="relative">
            <button
              onClick={() => { setShowSleepMenu(!showSleepMenu); setShowAudioMenu(false) }}
              className={`text-white/70 hover:text-white transition-colors ${sleepTimerEnd ? 'text-orange-400' : ''}`}
              title="Sleep timer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
            {showSleepMenu && (
              <div className="absolute bottom-full mb-2 right-0 bg-netflix-surface border border-netflix-border rounded-lg shadow-xl overflow-hidden min-w-36 z-30">
                <p className="text-[10px] text-netflix-muted px-3 pt-2 pb-1 uppercase tracking-wide">Sleep Timer</p>
                {SLEEP_OPTIONS.map((m) => (
                  <button
                    key={m}
                    onClick={() => setSleepTimer(m)}
                    className="w-full text-left px-3 py-2 text-sm text-netflix-text hover:text-white hover:bg-netflix-card transition-colors"
                  >
                    {m} minutes
                  </button>
                ))}
                {sleepTimerEnd && (
                  <button
                    onClick={cancelSleep}
                    className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-netflix-card transition-colors border-t border-netflix-border"
                  >
                    Cancel timer
                  </button>
                )}
              </div>
            )}
          </div>

          {/* PiP */}
          <button
            onClick={togglePiP}
            className="text-white/70 hover:text-white transition-colors"
            title="Picture in Picture"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10h4a1 1 0 011 1v6a1 1 0 01-1 1h-6a1 1 0 01-1-1v-3" />
              <rect x="3" y="3" width="13" height="9" rx="1" strokeWidth={2} />
            </svg>
          </button>

          {/* Recording (feature 3) */}
          {(onStartRecord || onStopRecord) && (
            <button
              onClick={recording ? onStopRecord : onStartRecord}
              className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-md border transition-colors ${recording ? 'bg-red-600 border-red-600 text-white' : 'border-white/30 text-white/70 hover:text-white hover:border-white/60'}`}
              title={recording ? 'Stop recording' : 'Record stream'}
            >
              <span className={`w-2 h-2 rounded-full ${recording ? 'bg-white animate-pulse' : 'bg-white/60'}`} />
              {recording ? 'Stop' : 'Rec'}
            </button>
          )}

          {/* EPG Guide */}
          <button
            onClick={() => setEpgVisible(!epgVisible)}
            className={`text-sm px-3 py-1 rounded-md border transition-colors ${epgVisible ? 'bg-netflix-red border-netflix-red text-white' : 'border-white/30 text-white/70 hover:text-white hover:border-white/60'}`}
          >
            Guide
          </button>

          {/* Fullscreen */}
          <button
            onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen()
              else document.documentElement.requestFullscreen()
            }}
            className="text-white/80 hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}

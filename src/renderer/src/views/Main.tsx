import React, { useEffect, useCallback, useMemo, useState, useRef } from 'react'
import { Channel, useAppStore } from '../store/useAppStore'
import Sidebar from '../components/Sidebar/Sidebar'
import PlayerArea from '../components/Player/PlayerArea'
import EPGBar from '../components/EPG/EPGBar'
import EPGGrid from '../components/EPG/EPGGrid'
import VOD from './VOD'
import ScheduleDialog from '../components/Schedule/ScheduleDialog'

export default function Main(): JSX.Element {
  const {
    view, setView,
    channels, setChannels, setCurrentChannel, currentChannel,
    isPlaying, setIsPlaying,
    volume, setVolume,
    epgVisible, setEpgVisible,
    sleepTimerEnd, setSleepTimerEnd,
    playlist, playlists,
    setPlaylist, setEpgData,
    parentalPin, setParentalPin, setParentalUnlocked,
    schedules
  } = useAppStore()

  const [showPlaylistMenu, setShowPlaylistMenu] = useState(false)
  const [showSettingsMenu, setShowSettingsMenu] = useState(false)
  const [showPinSetup, setShowPinSetup] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')
  const [pinStep, setPinStep] = useState<'enter' | 'confirm'>('enter')
  const [showScheduleDialog, setShowScheduleDialog] = useState(false)

  // Keyboard number jump state (feature 2)
  const [numberBuffer, setNumberBuffer] = useState('')
  const [showChannelHUD, setShowChannelHUD] = useState(false)
  const numberTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Schedule toast notification
  const [scheduleToast, setScheduleToast] = useState<string | null>(null)

  const liveChannels = useMemo(() => channels.filter((c) => c.type === 'live'), [channels])

  // Keyboard number jump — type digits to jump to channel by number (feature 2)
  function handleNumberKey(digit: string): void {
    const next = numberBuffer + digit
    setNumberBuffer(next)
    setShowChannelHUD(true)
    if (numberTimerRef.current) clearTimeout(numberTimerRef.current)
    numberTimerRef.current = setTimeout(() => {
      const idx = parseInt(next, 10) - 1
      if (idx >= 0 && idx < liveChannels.length) {
        setCurrentChannel(liveChannels[idx])
      }
      setNumberBuffer('')
      setShowChannelHUD(false)
    }, 1500)
  }

  // Schedule checker — runs every minute (feature 5)
  useEffect(() => {
    const check = (): void => {
      if (schedules.length === 0) return
      const now = new Date()
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      const due = schedules.find((s) => s.time === hhmm)
      if (due) {
        const ch = channels.find((c) => c.id === due.channelId)
        if (ch) {
          setCurrentChannel(ch)
          setView('live')
          setScheduleToast(`Auto-tuned to: ${due.channelName}`)
          setTimeout(() => setScheduleToast(null), 4000)
        }
      }
    }
    check()
    const interval = setInterval(check, 60000)
    return () => clearInterval(interval)
  }, [schedules, channels])

  // Sleep timer: check every 10s if the timer has expired
  useEffect(() => {
    if (!sleepTimerEnd) return
    const interval = setInterval(() => {
      if (Date.now() >= sleepTimerEnd) {
        const video = document.querySelector('video')
        if (video) video.pause()
        setIsPlaying(false)
        setSleepTimerEnd(null)
      }
    }, 10000)
    return () => clearInterval(interval)
  }, [sleepTimerEnd])

  const handleKey = useCallback((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === 'INPUT') return

    // Number keys → channel jump (feature 2)
    if (e.key >= '0' && e.key <= '9' && view === 'live') {
      handleNumberKey(e.key)
      return
    }

    switch (e.key) {
      case 'f': case 'F':
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen()
        break
      case 'm': case 'M':
        setVolume(volume === 0 ? 100 : 0)
        break
      case ' ':
        e.preventDefault()
        {
          const video = document.querySelector('video')
          if (video) {
            if (video.paused) { video.play(); setIsPlaying(true) }
            else { video.pause(); setIsPlaying(false) }
          }
        }
        break
      case 'g': case 'G':
        setEpgVisible(!epgVisible)
        break
      case 'ArrowRight': {
        const idx = liveChannels.findIndex((c) => c.id === currentChannel?.id)
        if (idx < liveChannels.length - 1) setCurrentChannel(liveChannels[idx + 1])
        break
      }
      case 'ArrowLeft': {
        const idx = liveChannels.findIndex((c) => c.id === currentChannel?.id)
        if (idx > 0) setCurrentChannel(liveChannels[idx - 1])
        break
      }
    }
  }, [volume, isPlaying, epgVisible, currentChannel, liveChannels])

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKey])

  async function switchPlaylist(pl: typeof playlist): Promise<void> {
    if (!pl) return
    setShowPlaylistMenu(false)
    setPlaylist(pl)
    try {
      const result = await window.api.loadPlaylist(pl.url, '', '')
      const chs = result.channels as Parameters<typeof setChannels>[0]
      setChannels(chs)
      setCurrentChannel(null)
      if (result.epgUrl) {
        window.api.loadEpg(result.epgUrl).then((epg) => setEpgData(epg as Parameters<typeof setEpgData>[0]))
      }
      window.api.loadSeries(pl.url).then((series) => {
        if (Array.isArray(series) && series.length > 0) {
          const cur = useAppStore.getState().channels
          useAppStore.setState({ channels: [...cur, ...series] })
        }
      })
    } catch { /* ignore */ }
  }

  function startPinSetup(): void {
    setShowSettingsMenu(false)
    setPinInput('')
    setPinConfirm('')
    setPinStep('enter')
    setShowPinSetup(true)
  }

  function savePinSetup(): void {
    if (pinStep === 'enter') {
      if (pinInput.length < 4) return
      setPinStep('confirm')
    } else {
      if (pinInput !== pinConfirm) {
        setPinConfirm('')
        return
      }
      setParentalPin(pinInput)
      window.api.storeSet('parentalPin', pinInput)
      setShowPinSetup(false)
    }
  }

  function removePin(): void {
    setParentalPin(null)
    setParentalUnlocked(false)
    window.api.storeSet('parentalPin', null)
    setShowSettingsMenu(false)
  }

  const isVodView = view === 'movies' || view === 'series'
  const activePlaylistName = playlist?.name || playlist?.username || 'Playlist'

  return (
    <div className="flex flex-col h-full relative" onClick={() => { setShowPlaylistMenu(false); setShowSettingsMenu(false) }}>
      {/* Top nav */}
      <nav className="flex items-center gap-1 px-4 py-2 bg-netflix-surface border-b border-netflix-border flex-shrink-0" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 mr-4 flex-shrink-0">
          <div className="w-6 h-6 rounded bg-netflix-red flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <span className="text-white font-bold text-sm">Cinexa</span>
        </div>

        {(['live', 'movies', 'series'] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              view === v ? 'bg-netflix-card text-white' : 'text-netflix-muted hover:text-white'
            }`}
          >
            {v === 'live' ? 'Live TV' : v === 'movies' ? 'Movies' : 'Series'}
          </button>
        ))}

        <div className="ml-auto flex items-center gap-2">
          {/* Playlist switcher */}
          {playlists.length > 1 && (
            <div className="relative">
              <button
                onClick={() => { setShowPlaylistMenu(!showPlaylistMenu); setShowSettingsMenu(false) }}
                className="flex items-center gap-1.5 text-xs text-netflix-muted hover:text-white transition-colors px-2 py-1.5 rounded-md hover:bg-netflix-card"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                {activePlaylistName}
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {showPlaylistMenu && (
                <div className="absolute top-full mt-1 right-0 bg-netflix-surface border border-netflix-border rounded-lg shadow-xl overflow-hidden min-w-48 z-50">
                  <p className="text-[10px] text-netflix-muted px-3 pt-2 pb-1 uppercase tracking-wide">Switch Playlist</p>
                  {playlists.map((pl, i) => {
                    const name = pl.name || pl.username || `Playlist ${i + 1}`
                    const isActive = pl.url === playlist?.url
                    return (
                      <button
                        key={i}
                        onClick={() => switchPlaylist(pl)}
                        className={`w-full text-left px-3 py-2 text-sm transition-colors flex items-center gap-2 ${isActive ? 'text-netflix-red' : 'text-netflix-text hover:text-white hover:bg-netflix-card'}`}
                      >
                        {isActive && <span className="w-1.5 h-1.5 rounded-full bg-netflix-red flex-shrink-0" />}
                        {!isActive && <span className="w-1.5 h-1.5 rounded-full bg-transparent flex-shrink-0" />}
                        <span className="truncate">{name}</span>
                      </button>
                    )
                  })}
                  <div className="border-t border-netflix-border">
                    <button
                      onClick={() => { setShowPlaylistMenu(false); setView('setup') }}
                      className="w-full text-left px-3 py-2 text-xs text-netflix-muted hover:text-white hover:bg-netflix-card transition-colors"
                    >
                      + Add playlist
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Settings gear */}
          <div className="relative">
            <button
              onClick={() => { setShowSettingsMenu(!showSettingsMenu); setShowPlaylistMenu(false) }}
              className="text-netflix-muted hover:text-white transition-colors p-1 rounded hover:bg-netflix-card"
              title="Settings"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            {showSettingsMenu && (
              <div className="absolute top-full mt-1 right-0 bg-netflix-surface border border-netflix-border rounded-lg shadow-xl overflow-hidden min-w-44 z-50">
                <p className="text-[10px] text-netflix-muted px-3 pt-2 pb-1 uppercase tracking-wide">Settings</p>
                <button
                  onClick={() => { setShowSettingsMenu(false); setView('setup') }}
                  className="w-full text-left px-3 py-2 text-sm text-netflix-text hover:text-white hover:bg-netflix-card transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Manage playlists
                </button>
                <button
                  onClick={() => { setShowSettingsMenu(false); setShowScheduleDialog(true) }}
                  className="w-full text-left px-3 py-2 text-sm text-netflix-text hover:text-white hover:bg-netflix-card transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Channel schedules
                </button>
                <button
                  onClick={startPinSetup}
                  className="w-full text-left px-3 py-2 text-sm text-netflix-text hover:text-white hover:bg-netflix-card transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  {parentalPin ? 'Change PIN' : 'Set parental PIN'}
                </button>
                {parentalPin && (
                  <button
                    onClick={removePin}
                    className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-netflix-card transition-colors flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                    </svg>
                    Remove PIN
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {view === 'live' && (
          <>
            <Sidebar onChannelSelect={(ch: Channel) => setCurrentChannel(ch)} />
            <div className="flex flex-col flex-1 overflow-hidden relative">
              <PlayerArea />
              <EPGBar />
              {epgVisible && <EPGGrid />}
            </div>
          </>
        )}
        {isVodView && <VOD />}
      </div>

      {/* Channel number jump HUD (feature 2) */}
      {showChannelHUD && (
        <div className="fixed bottom-20 right-8 z-50 bg-black/80 backdrop-blur-sm rounded-xl px-6 py-4 text-white text-4xl font-bold tracking-widest border border-white/20 pointer-events-none">
          <div className="text-sm text-white/60 text-center mb-1 font-normal tracking-normal">Channel</div>
          {numberBuffer}
        </div>
      )}

      {/* Schedule auto-tune toast (feature 5) */}
      {scheduleToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-netflix-red text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm font-medium">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {scheduleToast}
        </div>
      )}

      {/* Schedule manager dialog */}
      {showScheduleDialog && (
        <ScheduleDialog onClose={() => setShowScheduleDialog(false)} />
      )}

      {/* PIN Setup dialog */}
      {showPinSetup && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center" onClick={() => setShowPinSetup(false)}>
          <div className="bg-netflix-surface rounded-xl p-6 w-80 shadow-2xl border border-netflix-border" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-white font-semibold mb-1">
              {pinStep === 'enter' ? 'Set Parental PIN' : 'Confirm PIN'}
            </h3>
            <p className="text-netflix-muted text-xs mb-4">
              {pinStep === 'enter' ? 'Choose a PIN to lock adult content.' : 'Enter the same PIN again to confirm.'}
            </p>
            <input
              type="password"
              value={pinStep === 'enter' ? pinInput : pinConfirm}
              onChange={(e) => pinStep === 'enter' ? setPinInput(e.target.value) : setPinConfirm(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') savePinSetup() }}
              maxLength={8}
              autoFocus
              placeholder="····"
              className="w-full px-4 py-2 rounded-lg bg-netflix-card border border-netflix-border text-white text-center tracking-widest text-lg mb-4 focus:outline-none focus:border-netflix-red"
            />
            <div className="flex gap-2">
              <button onClick={() => setShowPinSetup(false)} className="flex-1 py-2 rounded-lg border border-netflix-border text-netflix-muted hover:text-white transition-colors text-sm">Cancel</button>
              <button onClick={savePinSetup} className="flex-1 py-2 rounded-lg bg-netflix-red text-white hover:bg-red-700 transition-colors text-sm font-medium">
                {pinStep === 'enter' ? 'Next' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

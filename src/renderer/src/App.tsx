import React, { useEffect, useState } from 'react'
import { useAppStore } from './store/useAppStore'
import Setup from './views/Setup'
import Main from './views/Main'

export default function App(): JSX.Element {
  const { view, setView, setPlaylist, setPlaylists, setChannels, setEpgData, setCurrentChannel } = useAppStore()
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    async function restore(): Promise<void> {
      try {
        // Restore saved playlists list
        const savedPlaylists = (await window.api.storeGet('playlists')) as Array<{
          url: string; username: string; password: string; epgUrl: string; name?: string
        }> | null

        // Restore active playlist (legacy key or derive from list)
        const savedPlaylist = (await window.api.storeGet('playlist')) as {
          url: string; username: string; password: string; epgUrl: string; name?: string
        } | null

        const playlists = savedPlaylists ?? (savedPlaylist ? [savedPlaylist] : [])
        const active = savedPlaylist ?? playlists[0] ?? null

        if (playlists.length > 0) setPlaylists(playlists)

        if (active?.url) {
          setPlaylist(active)
          const result = await window.api.loadPlaylist(active.url, '', '')
          const channels = result.channels as Parameters<typeof setChannels>[0]
          setChannels(channels)

          // Restore favorites
          const favorites = (await window.api.storeGet('favorites')) as string[] | null
          if (favorites) useAppStore.setState({ favorites })

          // Restore volume
          const vol = (await window.api.storeGet('volume')) as number | null
          if (vol != null) useAppStore.setState({ volume: vol })

          // Restore parental PIN
          const pin = (await window.api.storeGet('parentalPin')) as string | null
          if (pin) useAppStore.setState({ parentalPin: pin })

          // EPG + Series in background
          const epgUrl = active.epgUrl || result.epgUrl
          if (epgUrl) {
            window.api.loadEpg(epgUrl).then((epg) => {
              setEpgData(epg as Parameters<typeof setEpgData>[0])
            })
          }
          window.api.loadSeries(active.url).then((series) => {
            if (Array.isArray(series) && series.length > 0) {
              const cur = useAppStore.getState().channels
              useAppStore.setState({ channels: [...cur, ...series] })
            }
          })

          // Restore last channel
          const lastId = (await window.api.storeGet('lastChannelId')) as string | null
          if (lastId) {
            const lastCh = channels.find((c) => c.id === lastId) ?? null
            if (lastCh) setCurrentChannel(lastCh)
          }

          setView('live')
        } else {
          setView('setup')
        }
      } catch {
        setView('setup')
      } finally {
        setBooting(false)
      }
    }

    restore()
  }, [])

  if (booting) {
    return (
      <div className="flex items-center justify-center w-full h-full bg-netflix-bg">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-netflix-red flex items-center justify-center">
            <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full bg-netflix-red animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return view === 'setup' ? <Setup /> : <Main />
}

import React, { useState } from 'react'
import { useAppStore } from '../store/useAppStore'

function buildXtreamUrl(host: string, username: string, password: string): string {
  const base = host.replace(/\/$/, '')
  return `${base}/get.php?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}&type=m3u_plus&output=ts`
}

function isHostOnly(url: string): boolean {
  try {
    const u = new URL(url)
    return u.pathname === '/' || u.pathname === ''
  } catch {
    return false
  }
}

export default function Setup(): JSX.Element {
  const [host, setHost] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [channelCount, setChannelCount] = useState<number | null>(null)

  const { setPlaylist, setChannels, setView, setEpgData, playlist, playlists, setPlaylists } = useAppStore()
  const hasExistingPlaylist = !!playlist?.url

  const resolvedUrl =
    host.trim() && username.trim()
      ? isHostOnly(host.trim())
        ? buildXtreamUrl(host.trim(), username, password)
        : host.trim()
      : ''

  async function handleLoad(): Promise<void> {
    if (!host.trim()) { setError('Please enter the Host URL'); return }
    if (!username.trim()) { setError('Please enter your username'); return }
    if (!password.trim()) { setError('Please enter your password'); return }
    setError('')
    setLoading(true)
    setChannelCount(null)

    try {
      const result = await window.api.loadPlaylist(resolvedUrl, '', '')
      const channels = result.channels as Parameters<typeof setChannels>[0]

      if (channels.length === 0) {
        setError('Playlist loaded but no channels were found. Check your credentials.')
        setLoading(false)
        return
      }

      setChannelCount(channels.length)
      setChannels(channels)

      const playlistConfig = {
        url: resolvedUrl,
        username,
        password,
        epgUrl: result.epgUrl,
        name: name.trim() || username
      }
      setPlaylist(playlistConfig)

      // Add to saved playlists if not already there
      const exists = playlists.some((p) => p.url === resolvedUrl)
      const updatedPlaylists = exists
        ? playlists.map((p) => p.url === resolvedUrl ? playlistConfig : p)
        : [...playlists, playlistConfig]
      setPlaylists(updatedPlaylists)
      window.api.storeSet('playlists', updatedPlaylists)

      if (result.epgUrl) {
        window.api.loadEpg(result.epgUrl).then((epg) => {
          setEpgData(epg as Parameters<typeof setEpgData>[0])
        })
      }

      window.api.loadSeries(resolvedUrl).then((series) => {
        if (Array.isArray(series) && series.length > 0) {
          const cur = useAppStore.getState().channels
          useAppStore.setState({ channels: [...cur, ...series] })
        }
      })

      const favorites = (await window.api.storeGet('favorites')) as string[] | null
      if (favorites) useAppStore.setState({ favorites })

      const lastVolume = (await window.api.storeGet('volume')) as number | null
      if (lastVolume != null) useAppStore.setState({ volume: lastVolume })

      setTimeout(() => setView('live'), 800)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load playlist. Check your credentials and try again.')
    } finally {
      setLoading(false)
    }
  }

  async function deletePlaylist(url: string): Promise<void> {
    const updated = playlists.filter((p) => p.url !== url)
    setPlaylists(updated)
    window.api.storeSet('playlists', updated)
    if (playlist?.url === url) {
      if (updated.length > 0) {
        setPlaylist(updated[0])
      }
    }
  }

  async function activatePlaylist(pl: typeof playlists[0]): Promise<void> {
    setPlaylist(pl)
    setLoading(true)
    try {
      const result = await window.api.loadPlaylist(pl.url, '', '')
      const channels = result.channels as Parameters<typeof setChannels>[0]
      setChannels(channels)
      if (result.epgUrl) {
        window.api.loadEpg(result.epgUrl).then((epg) => setEpgData(epg as Parameters<typeof setEpgData>[0]))
      }
      window.api.loadSeries(pl.url).then((series) => {
        if (Array.isArray(series) && series.length > 0) {
          const cur = useAppStore.getState().channels
          useAppStore.setState({ channels: [...cur, ...series] })
        }
      })
      setView('live')
    } catch {
      setError('Failed to load playlist.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center w-full h-full bg-netflix-bg overflow-y-auto py-8">
      <div className="w-full max-w-md px-4">
        {/* Saved playlists */}
        {playlists.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-semibold text-netflix-muted uppercase tracking-wide mb-3">Saved Playlists</h2>
            <div className="space-y-2">
              {playlists.map((pl, i) => {
                const isActive = pl.url === playlist?.url
                return (
                  <div
                    key={i}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors ${isActive ? 'bg-netflix-surface border-netflix-red' : 'bg-netflix-surface border-netflix-border'}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">{pl.name || pl.username}</p>
                      <p className="text-netflix-muted text-xs truncate">{pl.username}@{new URL(pl.url).host}</p>
                    </div>
                    {isActive ? (
                      <span className="text-xs text-netflix-red font-medium flex-shrink-0">Active</span>
                    ) : (
                      <button
                        onClick={() => activatePlaylist(pl)}
                        className="text-xs text-netflix-muted hover:text-white transition-colors flex-shrink-0"
                      >
                        Switch
                      </button>
                    )}
                    <button
                      onClick={() => deletePlaylist(pl.url)}
                      className="text-netflix-muted hover:text-red-400 transition-colors flex-shrink-0"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Add new playlist form */}
        <div className="p-8 rounded-xl bg-netflix-surface border border-netflix-border shadow-2xl">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-netflix-red flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white flex-1">
              {playlists.length > 0 ? 'Add Playlist' : 'Cinexa'}
            </h1>
            {hasExistingPlaylist && (
              <button
                onClick={() => setView('live')}
                className="flex items-center gap-1.5 text-sm text-netflix-muted hover:text-white transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Cancel
              </button>
            )}
          </div>

          <p className="text-netflix-muted text-sm mb-5">
            {playlists.length > 0 ? 'Add another IPTV provider.' : 'Enter your IPTV provider details below.'}
          </p>

          <div className="space-y-4">
            {/* Optional name */}
            <div>
              <label className="block text-xs font-medium text-netflix-muted mb-1 uppercase tracking-wide">
                Name (optional)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Provider"
                className="w-full px-4 py-3 rounded-lg bg-netflix-card border border-netflix-border text-netflix-text placeholder-netflix-muted focus:outline-none focus:border-netflix-red transition-colors text-sm"
              />
            </div>

            {/* Host */}
            <div>
              <label className="block text-xs font-medium text-netflix-muted mb-1 uppercase tracking-wide">
                Host URL
              </label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="http://provider.com:8080"
                className="w-full px-4 py-3 rounded-lg bg-netflix-card border border-netflix-border text-netflix-text placeholder-netflix-muted focus:outline-none focus:border-netflix-red transition-colors text-sm font-mono"
              />
            </div>

            {/* Username + Password */}
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-xs font-medium text-netflix-muted mb-1 uppercase tracking-wide">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username"
                  className="w-full px-4 py-3 rounded-lg bg-netflix-card border border-netflix-border text-netflix-text placeholder-netflix-muted focus:outline-none focus:border-netflix-red transition-colors text-sm"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-medium text-netflix-muted mb-1 uppercase tracking-wide">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="password"
                  className="w-full px-4 py-3 rounded-lg bg-netflix-card border border-netflix-border text-netflix-text placeholder-netflix-muted focus:outline-none focus:border-netflix-red transition-colors text-sm"
                />
              </div>
            </div>

            {/* URL preview */}
            {resolvedUrl && (
              <div className="px-3 py-2 rounded-lg bg-netflix-card border border-netflix-border">
                <p className="text-[10px] text-netflix-muted uppercase tracking-wide mb-1">Playlist URL</p>
                <p className="text-xs text-netflix-text break-all font-mono opacity-70">{resolvedUrl}</p>
              </div>
            )}

            {/* Success */}
            {channelCount !== null && (
              <div className="px-4 py-3 rounded-lg bg-green-900/30 border border-green-700 text-green-400 text-sm flex items-center gap-2">
                <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                </svg>
                Found {channelCount.toLocaleString()} channels — loading app...
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="px-4 py-3 rounded-lg bg-red-900/30 border border-red-700 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleLoad}
              disabled={loading}
              className="w-full py-3 rounded-lg bg-netflix-red hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold transition-colors text-sm"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Loading playlist...
                </span>
              ) : (
                playlists.length > 0 ? 'Add Playlist' : 'Connect'
              )}
            </button>
          </div>

          <p className="text-netflix-muted text-xs mt-6 text-center">
            Your credentials are stored locally and never shared.
          </p>
        </div>
      </div>
    </div>
  )
}

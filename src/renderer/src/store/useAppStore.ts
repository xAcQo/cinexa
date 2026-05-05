import { create } from 'zustand'

export interface Channel {
  id: string
  name: string
  logo: string
  group: string
  url: string
  tvgId: string
  type: 'live' | 'vod'
  vodType?: 'movie' | 'series'
  catchup?: boolean
  catchupDays?: number
  streamId?: string
}

export interface Programme {
  title: string
  desc: string
  start: Date
  stop: Date
}

export interface PlaylistConfig {
  url: string
  username: string
  password: string
  epgUrl: string
  name?: string
}

export interface WatchHistoryEntry {
  channelId: string
  channelName: string
  channelLogo: string
  type: 'live' | 'vod'
  timestamp: number
}

export interface ScheduleEntry {
  channelId: string
  channelName: string
  channelLogo: string
  channelUrl: string
  time: string    // "HH:MM" 24h format
  label?: string
}

interface AppState {
  playlist: PlaylistConfig | null
  setPlaylist: (p: PlaylistConfig) => void

  playlists: PlaylistConfig[]
  setPlaylists: (p: PlaylistConfig[]) => void

  channels: Channel[]
  setChannels: (ch: Channel[]) => void

  currentChannel: Channel | null
  setCurrentChannel: (ch: Channel | null) => void

  favorites: string[]
  toggleFavorite: (id: string) => void

  search: string
  setSearch: (s: string) => void

  view: 'live' | 'movies' | 'series' | 'setup'
  setView: (v: 'live' | 'movies' | 'series' | 'setup') => void

  activeGroup: string | null
  setActiveGroup: (g: string | null) => void

  epgData: Record<string, Programme[]>
  setEpgData: (data: Record<string, Programme[]>) => void
  epgVisible: boolean
  setEpgVisible: (v: boolean) => void

  isPlaying: boolean
  setIsPlaying: (v: boolean) => void
  volume: number
  setVolume: (v: number) => void
  aspectRatio: 'contain' | 'cover' | 'fill'
  setAspectRatio: (r: 'contain' | 'cover' | 'fill') => void

  audioTracks: string[]
  setAudioTracks: (tracks: string[]) => void
  activeAudioTrack: number
  setActiveAudioTrack: (i: number) => void

  sleepTimerEnd: number | null
  setSleepTimerEnd: (t: number | null) => void

  parentalPin: string | null
  setParentalPin: (pin: string | null) => void
  parentalUnlocked: boolean
  setParentalUnlocked: (v: boolean) => void

  selectedSeries: Channel | null
  setSelectedSeries: (ch: Channel | null) => void

  // Watch history (unique feature 1)
  watchHistory: WatchHistoryEntry[]
  addToHistory: (ch: Channel) => void
  clearHistory: () => void

  // Channel schedules / auto-tune (unique feature 5)
  schedules: ScheduleEntry[]
  addSchedule: (s: ScheduleEntry) => void
  removeSchedule: (channelId: string, time: string) => void

  loading: boolean
  setLoading: (v: boolean) => void
  error: string | null
  setError: (e: string | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  playlist: null,
  setPlaylist: (p) => set({ playlist: p }),

  playlists: [],
  setPlaylists: (playlists) => set({ playlists }),

  channels: [],
  setChannels: (channels) => set({ channels }),

  currentChannel: null,
  setCurrentChannel: (currentChannel) => {
    set({ currentChannel, isPlaying: !!currentChannel })
    // Push to watch history whenever channel changes
    if (currentChannel) {
      set((s) => {
        const entry: WatchHistoryEntry = {
          channelId: currentChannel.id,
          channelName: currentChannel.name,
          channelLogo: currentChannel.logo,
          type: currentChannel.type,
          timestamp: Date.now()
        }
        const filtered = s.watchHistory.filter((h) => h.channelId !== currentChannel.id)
        return { watchHistory: [entry, ...filtered].slice(0, 50) }
      })
    }
  },

  favorites: [],
  toggleFavorite: (id) =>
    set((s) => ({
      favorites: s.favorites.includes(id)
        ? s.favorites.filter((f) => f !== id)
        : [...s.favorites, id]
    })),

  search: '',
  setSearch: (search) => set({ search }),

  view: 'setup',
  setView: (view) => set({ view }),

  activeGroup: null,
  setActiveGroup: (activeGroup) => set({ activeGroup }),

  epgData: {},
  setEpgData: (epgData) => set({ epgData }),
  epgVisible: false,
  setEpgVisible: (epgVisible) => set({ epgVisible }),

  isPlaying: false,
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  volume: 100,
  setVolume: (volume) => set({ volume }),
  aspectRatio: 'contain',
  setAspectRatio: (aspectRatio) => set({ aspectRatio }),

  audioTracks: [],
  setAudioTracks: (audioTracks) => set({ audioTracks }),
  activeAudioTrack: 0,
  setActiveAudioTrack: (activeAudioTrack) => set({ activeAudioTrack }),

  sleepTimerEnd: null,
  setSleepTimerEnd: (sleepTimerEnd) => set({ sleepTimerEnd }),

  parentalPin: null,
  setParentalPin: (parentalPin) => set({ parentalPin }),
  parentalUnlocked: false,
  setParentalUnlocked: (parentalUnlocked) => set({ parentalUnlocked }),

  selectedSeries: null,
  setSelectedSeries: (selectedSeries) => set({ selectedSeries }),

  watchHistory: [],
  addToHistory: (ch) =>
    set((s) => {
      const entry: WatchHistoryEntry = {
        channelId: ch.id,
        channelName: ch.name,
        channelLogo: ch.logo,
        type: ch.type,
        timestamp: Date.now()
      }
      const filtered = s.watchHistory.filter((h) => h.channelId !== ch.id)
      return { watchHistory: [entry, ...filtered].slice(0, 50) }
    }),
  clearHistory: () => set({ watchHistory: [] }),

  schedules: [],
  addSchedule: (s) =>
    set((st) => ({
      schedules: [...st.schedules.filter((x) => !(x.channelId === s.channelId && x.time === s.time)), s]
    })),
  removeSchedule: (channelId, time) =>
    set((s) => ({
      schedules: s.schedules.filter((x) => !(x.channelId === channelId && x.time === time))
    })),

  loading: false,
  setLoading: (loading) => set({ loading }),
  error: null,
  setError: (error) => set({ error })
}))

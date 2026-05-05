import Store from 'electron-store'

interface PlaylistConfig {
  url: string
  username: string
  password: string
  epgUrl: string
  name?: string
}

interface StoreSchema {
  playlist: { url: string; username: string; password: string; epgUrl: string } | null
  playlists: PlaylistConfig[]
  favorites: string[]
  lastChannelUrl: string | null
  lastChannelId: string | null
  volume: number
  parentalPin: string | null
}

const store = new Store<StoreSchema>({
  defaults: {
    playlist: null,
    playlists: [],
    favorites: [],
    lastChannelUrl: null,
    lastChannelId: null,
    volume: 100,
    parentalPin: null
  }
})

export default store

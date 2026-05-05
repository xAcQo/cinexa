export interface SeriesDetail {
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

export interface VodInfo {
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

export interface IpcApi {
  loadPlaylist: (url: string, username: string, password: string) => Promise<{ channels: unknown[]; epgUrl: string }>
  loadSeries: (playlistUrl: string) => Promise<unknown[]>
  loadSeriesInfo: (playlistUrl: string, seriesId: string) => Promise<SeriesDetail | null>
  loadVodInfo: (playlistUrl: string, vodId: string) => Promise<VodInfo | null>
  loadEpg: (url: string) => Promise<Record<string, unknown[]>>
  storeGet: (key: string) => Promise<unknown>
  storeSet: (key: string, value: unknown) => Promise<void>
}

declare global {
  interface Window {
    api: IpcApi
  }
}

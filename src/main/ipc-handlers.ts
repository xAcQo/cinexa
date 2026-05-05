import { ipcMain } from 'electron'
import { fetchM3U } from './m3u-parser'
import { fetchEpg } from './epg-parser'
import { fetchSeries } from './series-fetcher'
import { fetchSeriesDetail } from './series-info'
import { fetchVodInfo } from './vod-info'
import store from './store'

const MAX_CHANNELS = 20000

function isValidHttpUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

export function registerIpcHandlers(): void {
  ipcMain.handle('playlist:load', async (_e, { url, username, password }) => {
    if (!isValidHttpUrl(url)) throw new Error('Invalid playlist URL')
    const result = await fetchM3U(url, username, password)
    store.set('playlist', { url, username, password, epgUrl: result.epgUrl })
    const channels = result.channels.slice(0, MAX_CHANNELS)
    return { channels, epgUrl: result.epgUrl, total: result.channels.length }
  })

  ipcMain.handle('series:load', async (_e, playlistUrl: string) => {
    try {
      if (!isValidHttpUrl(playlistUrl)) return []
      return await fetchSeries(playlistUrl)
    } catch {
      return []
    }
  })

  ipcMain.handle('series:info', async (_e, playlistUrl: string, seriesId: string) => {
    try {
      if (!isValidHttpUrl(playlistUrl)) return null
      return await fetchSeriesDetail(playlistUrl, seriesId)
    } catch {
      return null
    }
  })

  ipcMain.handle('epg:load', async (_e, url: string) => {
    try {
      if (!isValidHttpUrl(url)) return {}
      return await fetchEpg(url)
    } catch {
      return {}
    }
  })

  ipcMain.handle('vod:info', async (_e, playlistUrl: string, vodId: string) => {
    try {
      if (!isValidHttpUrl(playlistUrl)) return null
      return await fetchVodInfo(playlistUrl, vodId)
    } catch {
      return null
    }
  })

  ipcMain.handle('store:get', (_e, key: string) => {
    return store.get(key as never)
  })

  ipcMain.handle('store:set', (_e, key: string, value: unknown) => {
    store.set(key as never, value as never)
  })
}

import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  loadPlaylist: (url: string, username: string, password: string) =>
    ipcRenderer.invoke('playlist:load', { url, username, password }),

  loadSeries: (playlistUrl: string) => ipcRenderer.invoke('series:load', playlistUrl),
  loadSeriesInfo: (playlistUrl: string, seriesId: string) =>
    ipcRenderer.invoke('series:info', playlistUrl, seriesId),
  loadVodInfo: (playlistUrl: string, vodId: string) =>
    ipcRenderer.invoke('vod:info', playlistUrl, vodId),

  loadEpg: (url: string) => ipcRenderer.invoke('epg:load', url),

  storeGet: (key: string) => ipcRenderer.invoke('store:get', key),
  storeSet: (key: string, value: unknown) => ipcRenderer.invoke('store:set', key, value)
})

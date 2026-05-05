// Xtream Codes API: series are not in the M3U, they need a separate API call

export interface SeriesEntry {
  id: string
  name: string
  logo: string
  group: string
  url: string
  tvgId: string
  type: 'vod'
  vodType: 'series'
}

function extractXtreamBase(playlistUrl: string): { base: string; username: string; password: string } | null {
  try {
    const u = new URL(playlistUrl)
    const username = u.searchParams.get('username') ?? ''
    const password = u.searchParams.get('password') ?? ''
    const base = `${u.protocol}//${u.host}`
    if (!username || !password) return null
    return { base, username, password }
  } catch {
    return null
  }
}

export async function fetchSeries(playlistUrl: string): Promise<SeriesEntry[]> {
  const info = extractXtreamBase(playlistUrl)
  if (!info) return []

  const { base, username, password } = info
  const apiUrl = `${base}/player_api.php?username=${username}&password=${password}&action=get_series`

  const res = await fetch(apiUrl)
  if (!res.ok) return []

  const data = await res.json() as Array<{
    series_id: number
    name: string
    cover: string
    category_name?: string
  }>

  if (!Array.isArray(data)) return []

  return data.map((s) => ({
    id: `series_${s.series_id}`,
    name: s.name,
    logo: s.cover ?? '',
    group: s.category_name ?? 'Series',
    url: `${base}/series/${username}/${password}/${s.series_id}`,
    tvgId: String(s.series_id),
    type: 'vod' as const,
    vodType: 'series' as const
  }))
}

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

export interface Episode {
  id: string
  title: string
  episodeNum: number
  season: number
  extension: string
  plot?: string
  duration?: string
  thumbnail?: string
}

export interface SeriesDetail {
  name: string
  cover: string
  plot?: string
  rating?: string
  genre?: string
  seasons: Array<{ seasonNumber: number; name: string; cover?: string }>
  episodes: Record<number, Episode[]>
  baseUrl: string
  username: string
  password: string
}

export async function fetchSeriesDetail(playlistUrl: string, seriesId: string): Promise<SeriesDetail | null> {
  const info = extractXtreamBase(playlistUrl)
  if (!info) return null

  const { base, username, password } = info
  const url = `${base}/player_api.php?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}&action=get_series_info&series_id=${seriesId}`

  const res = await fetch(url)
  if (!res.ok) return null

  let data: Record<string, unknown>
  try {
    data = await res.json() as Record<string, unknown>
  } catch {
    return null
  }

  if (!data || typeof data !== 'object') return null

  type RawEp = {
    id?: number | string
    title?: string
    episode_num?: number
    season?: number
    container_extension?: string
    info?: { plot?: string; duration?: string; movie_image?: string }
  }

  const rawEps = (data.episodes ?? {}) as Record<string, RawEp[]>
  const episodes: Record<number, Episode[]> = {}

  for (const [seasonKey, epList] of Object.entries(rawEps)) {
    const seasonNum = Number(seasonKey)
    episodes[seasonNum] = (epList ?? []).map((ep) => ({
      id: String(ep.id ?? ''),
      title: ep.title || `Episode ${ep.episode_num ?? '?'}`,
      episodeNum: ep.episode_num ?? 0,
      season: ep.season ?? seasonNum,
      extension: ep.container_extension ?? 'mp4',
      plot: ep.info?.plot,
      duration: ep.info?.duration,
      thumbnail: ep.info?.movie_image
    }))
  }

  type RawSeason = { season_number?: number; name?: string; cover?: string }
  const rawSeasons = (data.seasons as RawSeason[] | undefined) ??
    Object.keys(rawEps).map((k) => ({ season_number: Number(k) }))

  const seasons = rawSeasons
    .map((s) => ({
      seasonNumber: s.season_number ?? 0,
      name: s.name || `Season ${s.season_number ?? '?'}`,
      cover: s.cover
    }))
    .sort((a, b) => a.seasonNumber - b.seasonNumber)

  const infoObj = (data.info ?? {}) as Record<string, unknown>

  return {
    name: (infoObj.name as string) ?? '',
    cover: (infoObj.cover as string) ?? '',
    plot: infoObj.plot as string | undefined,
    rating: infoObj.rating as string | undefined,
    genre: infoObj.genre as string | undefined,
    seasons,
    episodes,
    baseUrl: base,
    username,
    password
  }
}

// Build catchup (timeshift) URL for a past programme
export function buildCatchupUrl(
  playlistUrl: string,
  streamId: string,
  start: Date,
  durationMinutes: number
): string | null {
  const info = extractXtreamBase(playlistUrl)
  if (!info) return null
  const { base, username, password } = info

  const pad = (n: number): string => String(n).padStart(2, '0')
  const y = start.getFullYear()
  const mo = pad(start.getMonth() + 1)
  const d = pad(start.getDate())
  const h = pad(start.getHours())
  const mi = pad(start.getMinutes())

  return `${base}/timeshift/${username}/${password}/${durationMinutes}/${y}-${mo}-${d}:${h}-${mi}/${streamId}.ts`
}

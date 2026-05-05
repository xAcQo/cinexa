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

function formatMinutes(minutes: number): string {
  if (!minutes || minutes <= 0) return ''
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}h ${m > 0 ? m + 'm' : ''}`.trim() : `${m}m`
}

export async function fetchVodInfo(playlistUrl: string, vodId: string): Promise<VodInfo | null> {
  const creds = extractXtreamBase(playlistUrl)
  if (!creds) return null

  const { base, username, password } = creds
  const url = `${base}/player_api.php?username=${username}&password=${password}&action=get_vod_info&vod_id=${vodId}`

  try {
    const res = await fetch(url)
    if (!res.ok) return null

    const data = await res.json() as {
      info?: {
        name?: string
        plot?: string
        cast?: string
        director?: string
        genre?: string
        releasedate?: string
        rating?: string
        cover_big?: string
        movie_image?: string
        episode_run_time?: string | number
      }
    }

    const i = data?.info
    if (!i) return null

    const runTime = Number(i.episode_run_time ?? 0)

    return {
      name: i.name ?? '',
      plot: i.plot || undefined,
      cast: i.cast || undefined,
      director: i.director || undefined,
      genre: i.genre || undefined,
      releaseDate: i.releasedate || undefined,
      rating: i.rating || undefined,
      cover: i.cover_big || i.movie_image || undefined,
      duration: formatMinutes(runTime) || undefined
    }
  } catch {
    return null
  }
}

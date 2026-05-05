export interface ParsedChannel {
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

function detectTypeFromUrl(url: string): { type: 'live' | 'vod'; vodType?: 'movie' | 'series' } | null {
  // Xtream Codes URL path is definitive — check this first
  if (/\/movie\//i.test(url)) return { type: 'vod', vodType: 'movie' }
  if (/\/series\//i.test(url)) return { type: 'vod', vodType: 'series' }
  if (/\/live\//i.test(url)) return { type: 'live' }
  return null
}

const VOD_GROUP_KEYWORDS = ['movies', 'vod', 'films', 'cinema', 'movie']
const SERIES_GROUP_KEYWORDS = ['series', 'tv shows', 'shows', 'tv-shows']

function detectTypeFromGroup(group: string): { type: 'live' | 'vod'; vodType?: 'movie' | 'series' } {
  const g = group.toLowerCase()
  if (SERIES_GROUP_KEYWORDS.some((v) => g.includes(v))) return { type: 'vod', vodType: 'series' }
  if (VOD_GROUP_KEYWORDS.some((v) => g.includes(v))) return { type: 'vod', vodType: 'movie' }
  return { type: 'live' }
}

function extractStreamId(url: string): string | undefined {
  // Xtream live: /live/user/pass/12345.ts  or  /12345.ts
  const m = url.match(/\/(\d+)\.(ts|m3u8)(\?.*)?$/)
  return m?.[1]
}

export async function fetchM3U(
  url: string,
  _username: string,
  _password: string
): Promise<{ channels: ParsedChannel[]; epgUrl: string }> {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Failed to load playlist: ${response.status} ${response.statusText}`)
  }

  const text = await response.text()

  if (!text.trim().startsWith('#EXTM3U')) {
    throw new Error('Invalid playlist format. Make sure your Host URL and credentials are correct.')
  }

  return parseM3U(text)
}

export function parseM3U(text: string): { channels: ParsedChannel[]; epgUrl: string } {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  const channels: ParsedChannel[] = []
  let epgUrl = ''

  const headerLine = lines.find((l) => l.startsWith('#EXTM3U'))
  if (headerLine) {
    const epgMatch = headerLine.match(/(?:url-tvg|x-tvg-url)="([^"]+)"/)
    if (epgMatch) epgUrl = epgMatch[1]
  }

  let currentMeta: Partial<ParsedChannel> | null = null

  for (const line of lines) {
    if (line.startsWith('#EXTINF:')) {
      const nameMatch = line.match(/,(.+)$/)
      const tvgIdMatch = line.match(/tvg-id="([^"]*)"/)
      const tvgLogoMatch = line.match(/tvg-logo="([^"]*)"/)
      const groupMatch = line.match(/group-title="([^"]*)"/)
      const catchupMatch = line.match(/catchup="([^"]*)"/)
      const catchupDaysMatch = line.match(/catchup-days="([^"]*)"/)
      const tvgRecMatch = line.match(/tvg-rec="([^"]*)"/)

      const name = nameMatch?.[1]?.trim() ?? 'Unknown'
      const group = groupMatch?.[1]?.trim() ?? 'General'
      const hasCatchup =
        (catchupMatch && catchupMatch[1] !== 'default' ? catchupMatch[1] !== 'false' : !!catchupMatch) ||
        tvgRecMatch?.[1] === '1'

      currentMeta = {
        name,
        logo: tvgLogoMatch?.[1] ?? '',
        group,
        tvgId: tvgIdMatch?.[1] ?? '',
        catchup: hasCatchup || undefined,
        catchupDays: catchupDaysMatch ? Number(catchupDaysMatch[1]) : undefined
      }
    } else if (
      currentMeta &&
      (line.startsWith('http') || line.startsWith('rtsp') || line.startsWith('rtmp'))
    ) {
      // URL path is more reliable than group-title keywords for Xtream Codes
      const detected = detectTypeFromUrl(line) ?? detectTypeFromGroup(currentMeta.group ?? '')
      channels.push({
        id: `${currentMeta.tvgId || currentMeta.name}_${channels.length}`,
        name: currentMeta.name!,
        logo: currentMeta.logo!,
        group: currentMeta.group!,
        url: line,
        tvgId: currentMeta.tvgId!,
        type: detected.type,
        vodType: detected.vodType,
        catchup: currentMeta.catchup,
        catchupDays: currentMeta.catchupDays,
        streamId: detected.type === 'live' ? extractStreamId(line) : undefined
      })
      currentMeta = null
    }
  }

  return { channels, epgUrl }
}

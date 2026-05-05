import { XMLParser } from 'fast-xml-parser'

export interface Programme {
  title: string
  desc: string
  start: string
  stop: string
}

export async function fetchEpg(url: string): Promise<Record<string, Programme[]>> {
  if (!url) return {}

  const response = await fetch(url)
  if (!response.ok) return {}

  const text = await response.text()
  return parseXmltvText(text)
}

export function parseXmltvText(xml: string): Record<string, Programme[]> {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' })
  const result = parser.parse(xml)

  const programmes: Record<string, Programme[]> = {}

  const rawProgrammes = result?.tv?.programme
  if (!rawProgrammes) return programmes

  const list = Array.isArray(rawProgrammes) ? rawProgrammes : [rawProgrammes]

  for (const p of list) {
    const channelId = p['@_channel']
    if (!channelId) continue

    const title =
      typeof p.title === 'string' ? p.title : p.title?.['#text'] ?? p.title ?? 'Unknown'
    const desc =
      typeof p.desc === 'string' ? p.desc : p.desc?.['#text'] ?? ''

    if (!programmes[channelId]) programmes[channelId] = []
    programmes[channelId].push({
      title,
      desc,
      start: p['@_start'] ?? '',
      stop: p['@_stop'] ?? ''
    })
  }

  return programmes
}

export function xmltvDateToDate(xmltvDate: string): Date {
  // Format: 20240101120000 +0000
  const match = xmltvDate.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-]\d{4})?/)
  if (!match) return new Date()
  const [, year, month, day, hour, min, sec, tz] = match
  const iso = `${year}-${month}-${day}T${hour}:${min}:${sec}${tz ? tz.replace(/(\d{2})(\d{2})$/, ':$1:$2') : 'Z'}`
  return new Date(iso)
}

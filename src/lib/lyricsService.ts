import { LyricLine, SAMPLE_LYRICS } from './webPlayerStore'

// In-memory cache for fetched lyrics
const lyricsCache = new Map<string, LyricLine[]>()

/**
 * Parses an LRC formatted string into an array of LyricLine objects with second timestamps.
 */
export function parseLrc(lrcText: string): LyricLine[] {
    if (!lrcText) return []
    const lines = lrcText.split('\n')
    const result: LyricLine[] = []

    // Match [mm:ss.xx] or [mm:ss]
    const timeRegex = /\[(\d{1,2}):(\d{1,2})(?:\.(\d{1,3}))?\]/g

    for (const line of lines) {
        const text = line.replace(timeRegex, '').trim()
        if (!text) continue

        let match: RegExpExecArray | null
        timeRegex.lastIndex = 0
        while ((match = timeRegex.exec(line)) !== null) {
            const minutes = parseInt(match[1], 10)
            const seconds = parseInt(match[2], 10)
            const hundredths = match[3] ? parseInt(match[3].padEnd(3, '0').slice(0, 3), 10) / 1000 : 0
            const totalSeconds = minutes * 60 + seconds + hundredths

            result.push({
                time: Math.round(totalSeconds * 100) / 100,
                text,
            })
        }
    }

    return result.sort((a, b) => a.time - b.time)
}

/**
 * Strips noisy video title tags and extracts probable artist and track names.
 */
export function sanitizeSongInfo(rawTitle: string, rawChannel: string): { artist: string; track: string } {
    let title = rawTitle || ''
    let artist = rawChannel || ''

    // Common YouTube noise phrases
    const noisePatterns = [
        /\((?:official|music|video|audio|lyric|lyrics|remastered|hd|4k|visualizer|live|acoustic|edit|slowed|reverb)[^)]*\)/gi,
        /\[(?:official|music|video|audio|lyric|lyrics|remastered|hd|4k|visualizer|live|acoustic|edit|slowed|reverb)[^\]]*\]/gi,
        /\b(?:official music video|official video|official audio|lyrics video|lyric video|music video)\b/gi,
        /\b(?:ft\.|feat\.)\s+[a-zA-Z0-9_\s&,.-]+/gi,
    ]

    for (const pattern of noisePatterns) {
        title = title.replace(pattern, '')
    }

    // Check if title has "Artist - Track" format
    if (title.includes(' - ')) {
        const parts = title.split(' - ')
        if (parts.length >= 2) {
            artist = parts[0].trim()
            title = parts.slice(1).join(' - ').trim()
        }
    } else if (title.includes(' – ')) {
        // En dash
        const parts = title.split(' – ')
        if (parts.length >= 2) {
            artist = parts[0].trim()
            title = parts.slice(1).join(' – ').trim()
        }
    }

    // Final cleanup of extra whitespace/symbols
    artist = artist.replace(/^VEVO|VEVO$/gi, '').trim()
    title = title.replace(/["'""'']/g, '').trim()

    return {
        artist: artist || rawChannel,
        track: title || rawTitle,
    }
}

/**
 * Fetches synchronized lyrics from LRCLIB API with automatic title cleaning and local fallbacks.
 */
export async function fetchLyrics(videoId: string, title: string, channel: string): Promise<LyricLine[]> {
    if (!videoId) return []

    // Check cache first
    if (lyricsCache.has(videoId)) {
        return lyricsCache.get(videoId)!
    }

    // Check pre-populated local sample lyrics
    if (SAMPLE_LYRICS[videoId] && SAMPLE_LYRICS[videoId].length > 0) {
        lyricsCache.set(videoId, SAMPLE_LYRICS[videoId])
        return SAMPLE_LYRICS[videoId]
    }

    const { artist, track } = sanitizeSongInfo(title, channel)

    // Strategy 1: Direct exact match on LRCLIB
    try {
        const url = `https://lrclib.net/api/get?artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(track)}`
        const res = await fetch(url, { headers: { 'User-Agent': 'OpenTube-Web/2.1.0' } })
        if (res.ok) {
            const data = await res.json()
            if (data.syncedLyrics) {
                const parsed = parseLrc(data.syncedLyrics)
                if (parsed.length > 0) {
                    lyricsCache.set(videoId, parsed)
                    return parsed
                }
            }
        }
    } catch {
        // Fall through to search strategy
    }

    // Strategy 2: Fuzzy search on LRCLIB
    try {
        const query = `${artist} ${track}`.trim()
        const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`
        const res = await fetch(searchUrl, { headers: { 'User-Agent': 'OpenTube-Web/2.1.0' } })
        if (res.ok) {
            const list = await res.json()
            if (Array.isArray(list) && list.length > 0) {
                // Find first item with synced lyrics
                const match = list.find((item: any) => item.syncedLyrics)
                if (match && match.syncedLyrics) {
                    const parsed = parseLrc(match.syncedLyrics)
                    if (parsed.length > 0) {
                        lyricsCache.set(videoId, parsed)
                        return parsed
                    }
                }
            }
        }
    } catch {
        // Ignore network errors
    }

    return []
}

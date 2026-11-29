import { PlayableItem, SAMPLE_FEED_ITEMS } from './webPlayerStore'

// Resilient list of public Invidious instances with open CORS
const INVIDIOUS_INSTANCES = [
    'https://yt.chocolatemoo53.com',
    'https://invidious.jing.rocks',
    'https://invidious.f5.si',
    'https://inv.tux.pizza',
    'https://invidious.drgns.space',
]

/**
 * Extracts a YouTube 11-character video ID from a URL, iframe snippet, or bare string.
 */
export function extractYouTubeVideoId(input: string): string | null {
    if (!input) return null
    const trimmed = input.trim()

    // 11-character video ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
        return trimmed
    }

    // Standard YouTube URLs
    const patterns = [
        /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([a-zA-Z0-9_-]{11})/,
        /music\.youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
    ]

    for (const pattern of patterns) {
        const match = trimmed.match(pattern)
        if (match && match[1]) {
            return match[1]
        }
    }

    return null
}

export function formatDuration(seconds: number): string {
    if (!seconds || isNaN(seconds) || seconds <= 0) return '0:00'
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)
    const paddedSecs = secs < 10 ? `0${secs}` : `${secs}`

    if (hrs > 0) {
        const paddedMins = mins < 10 ? `0${mins}` : `${mins}`
        return `${hrs}:${paddedMins}:${paddedSecs}`
    }
    return `${mins}:${paddedSecs}`
}

export function formatViews(views: number | undefined): string {
    if (!views || isNaN(views)) return 'Trending'
    if (views >= 1_000_000_000) return `${(views / 1_000_000_000).toFixed(1)}B views`
    if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M views`
    if (views >= 1_000) return `${(views / 1_000).toFixed(1)}K views`
    return `${views} views`
}

/**
 * Safely fetches JSON from an Invidious endpoint, trying instances with timeout.
 */
async function fetchInvidiousEndpoint(path: string, timeoutMs = 4500): Promise<any> {
    for (const instance of INVIDIOUS_INSTANCES) {
        try {
            const controller = new AbortController()
            const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
            const url = `${instance}${path}`
            const res = await fetch(url, {
                signal: controller.signal,
                headers: {
                    Accept: 'application/json',
                },
            })
            clearTimeout(timeoutId)

            if (res.ok) {
                const data = await res.json()
                if (data && (Array.isArray(data) || typeof data === 'object')) {
                    return data
                }
            }
        } catch {
            // Try next instance
        }
    }
    return null
}

/**
 * Transforms an Invidious search/trending/related item into OpenTube PlayableItem.
 */
function mapInvidiousItem(raw: any, defaultType: 'video' | 'music' = 'video'): PlayableItem | null {
    const id = raw.videoId || raw.id
    if (!id || typeof id !== 'string') return null

    const durationSeconds = raw.lengthSeconds || raw.duration || 0
    const duration = formatDuration(durationSeconds)
    const views = formatViews(raw.viewCount || raw.views)
    const published = raw.publishedText || raw.published || 'Recently'
    const thumbnail =
        raw.videoThumbnails?.[0]?.url ||
        `https://i.ytimg.com/vi/${id}/hqdefault.jpg`

    return {
        id,
        title: raw.title || 'Untitled Stream',
        channel: raw.author || raw.authorTitle || 'YouTube Artist',
        thumbnail,
        duration,
        durationSeconds,
        views,
        published,
        type: defaultType,
        badge: raw.isLive ? 'LIVE' : defaultType === 'music' ? 'Music' : undefined,
    }
}

/**
 * Live search for videos and music with automatic fallback.
 */
export async function searchYouTube(query: string, type: 'video' | 'music' = 'video'): Promise<PlayableItem[]> {
    if (!query || !query.trim()) {
        return SAMPLE_FEED_ITEMS
    }

    const trimmed = query.trim()
    const directVideoId = extractYouTubeVideoId(trimmed)

    // Direct YouTube link or ID pasted
    if (directVideoId) {
        // Return immediate playable item for the pasted ID
        const directItem: PlayableItem = {
            id: directVideoId,
            title: `YouTube Video (${directVideoId})`,
            channel: 'YouTube Direct',
            thumbnail: `https://i.ytimg.com/vi/${directVideoId}/hqdefault.jpg`,
            duration: 'Playing',
            durationSeconds: 300,
            views: 'Direct Play',
            published: 'Instant',
            type,
            badge: 'Direct Stream',
        }

        // Attempt to fetch real title & channel in background
        fetchInvidiousEndpoint(`/api/v1/videos/${directVideoId}`, 3000).then((details) => {
            if (details && details.title) {
                directItem.title = details.title
                directItem.channel = details.author || details.authorTitle || directItem.channel
                directItem.durationSeconds = details.lengthSeconds || directItem.durationSeconds
                directItem.duration = formatDuration(directItem.durationSeconds)
            }
        }).catch(() => {})

        return [directItem]
    }

    // Live search query via Invidious API
    const encodedQuery = encodeURIComponent(trimmed)
    const searchPath = `/api/v1/search?q=${encodedQuery}&type=video`
    const rawResults = await fetchInvidiousEndpoint(searchPath)

    if (Array.isArray(rawResults) && rawResults.length > 0) {
        const mapped = rawResults
            .map((item) => mapInvidiousItem(item, type))
            .filter((item): item is PlayableItem => item !== null)

        if (mapped.length > 0) {
            return mapped
        }
    }

    // Graceful fallback to filtering sample feed
    const lower = trimmed.toLowerCase()
    const localFiltered = SAMPLE_FEED_ITEMS.filter(
        (item) => item.title.toLowerCase().includes(lower) || item.channel.toLowerCase().includes(lower)
    )

    return localFiltered.length > 0 ? localFiltered : SAMPLE_FEED_ITEMS
}

/**
 * Fetches trending general videos.
 */
export async function fetchTrendingVideos(): Promise<PlayableItem[]> {
    const rawResults = await fetchInvidiousEndpoint('/api/v1/trending')
    if (Array.isArray(rawResults) && rawResults.length > 0) {
        const mapped = rawResults
            .map((item) => mapInvidiousItem(item, 'video'))
            .filter((item): item is PlayableItem => item !== null)
        if (mapped.length > 0) {
            return mapped
        }
    }
    return SAMPLE_FEED_ITEMS
}

/**
 * Fetches trending music tracks and chart hits.
 */
export async function fetchTrendingMusic(): Promise<PlayableItem[]> {
    const rawResults = await fetchInvidiousEndpoint('/api/v1/trending?type=music')
    if (Array.isArray(rawResults) && rawResults.length > 0) {
        const mapped = rawResults
            .map((item) => mapInvidiousItem(item, 'music'))
            .filter((item): item is PlayableItem => item !== null)
        if (mapped.length > 0) {
            return mapped
        }
    }
    // Fallback to music-tagged samples
    const musicSamples = SAMPLE_FEED_ITEMS.filter((item) => item.type === 'music')
    return musicSamples.length > 0 ? musicSamples : SAMPLE_FEED_ITEMS
}

/**
 * Fetches related recommended videos for a given video ID to power autoplay.
 */
export async function fetchRelatedVideos(videoId: string): Promise<PlayableItem[]> {
    if (!videoId) return []
    const details = await fetchInvidiousEndpoint(`/api/v1/videos/${videoId}`)
    if (details && Array.isArray(details.recommendedVideos)) {
        const mapped = details.recommendedVideos
            .map((item: any) => mapInvidiousItem(item, 'music'))
            .filter((item: any): item is PlayableItem => item !== null)
        if (mapped.length > 0) {
            return mapped
        }
    }
    return SAMPLE_FEED_ITEMS.filter((item) => item.id !== videoId)
}

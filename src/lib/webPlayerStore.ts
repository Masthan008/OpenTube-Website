export interface PlayableItem {
    id: string
    title: string
    channel: string
    thumbnail: string
    duration: string
    durationSeconds: number
    views: string
    published: string
    type: 'video' | 'music' | 'short'
    badge?: string
}

export interface LyricLine {
    time: number // in seconds
    text: string
}

export interface ChatMessage {
    id: string
    sender: string
    text: string
    timestamp: string
    isSelf?: boolean
}

export interface FloatingReaction {
    id: string
    emoji: string
    x: number // percentage
}

// Curated high-quality open-source & music catalog for instant web playback
export const SAMPLE_FEED_ITEMS: PlayableItem[] = [
    {
        id: 'dQw4w9WgXcQ',
        title: 'Rick Astley - Never Gonna Give You Up (Official Music Video)',
        channel: 'Rick Astley',
        thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=640&q=80',
        duration: '3:32',
        durationSeconds: 212,
        views: '1.5B views',
        published: '14 years ago',
        type: 'music',
        badge: 'Classic Pop',
    },
    {
        id: 'jfKfPfyJRdk',
        title: 'lofi hip hop radio 📚 - beats to relax/study to',
        channel: 'Lofi Girl',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=640&q=80',
        duration: 'Live',
        durationSeconds: 9999,
        views: '45K watching',
        published: 'Live stream',
        type: 'music',
        badge: 'Lo-Fi Chill',
    },
    {
        id: '5qap5aO4i9A',
        title: 'Lofi Hip Hop Chill Beats Mix [Study / Sleep / Work]',
        channel: 'ChilledCow Records',
        thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=640&q=80',
        duration: '1:42:15',
        durationSeconds: 6135,
        views: '12M views',
        published: '1 year ago',
        type: 'music',
        badge: 'Beats',
    },
    {
        id: 'M576WGiDBdQ',
        title: 'Synthwave Radio - Chill synth / retrowave aesthetic tracks',
        channel: 'Lofi Pulse',
        thumbnail: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=640&q=80',
        duration: '48:20',
        durationSeconds: 2900,
        views: '3.4M views',
        published: '8 months ago',
        type: 'music',
        badge: 'Synthwave',
    },
    {
        id: 'kJQP7kiw5Fk',
        title: 'Luis Fonsi - Despacito ft. Daddy Yankee',
        channel: 'Luis Fonsi',
        thumbnail: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=640&q=80',
        duration: '4:42',
        durationSeconds: 282,
        views: '8.4B views',
        published: '7 years ago',
        type: 'music',
        badge: 'Latin Pop',
    },
    {
        id: 'k2qgadSvNyU',
        title: 'Dua Lipa - New Rules (Official Music Video)',
        channel: 'Dua Lipa',
        thumbnail: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=640&q=80',
        duration: '3:45',
        durationSeconds: 225,
        views: '2.9B views',
        published: '6 years ago',
        type: 'music',
        badge: 'Electro Pop',
    },
    {
        id: 'fJ9rUzIMcZQ',
        title: 'Queen – Bohemian Rhapsody (Official Video Remastered)',
        channel: 'Queen Official',
        thumbnail: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=640&q=80',
        duration: '5:59',
        durationSeconds: 359,
        views: '1.7B views',
        published: '15 years ago',
        type: 'music',
        badge: 'Rock Legend',
    },
    {
        id: 'OPf0YbXqDm0',
        title: 'Mark Ronson - Uptown Funk ft. Bruno Mars',
        channel: 'MarkRonsonVEVO',
        thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=640&q=80',
        duration: '4:30',
        durationSeconds: 270,
        views: '5.1B views',
        published: '9 years ago',
        type: 'music',
        badge: 'Funk / Pop',
    },
]

export const SAMPLE_LYRICS: Record<string, LyricLine[]> = {
    dQw4w9WgXcQ: [
        { time: 18, text: "We're no strangers to love" },
        { time: 22, text: 'You know the rules and so do I' },
        { time: 26, text: "A full commitment's what I'm thinking of" },
        { time: 31, text: "You wouldn't get this from any other guy" },
        { time: 35, text: 'I just wanna tell you how I\'m feeling' },
        { time: 40, text: 'Gotta make you understand' },
        { time: 43, text: 'Never gonna give you up' },
        { time: 45, text: 'Never gonna let you down' },
        { time: 47, text: 'Never gonna run around and desert you' },
        { time: 51, text: 'Never gonna make you cry' },
        { time: 53, text: 'Never gonna say goodbye' },
        { time: 56, text: 'Never gonna tell a lie and hurt you' },
    ],
}

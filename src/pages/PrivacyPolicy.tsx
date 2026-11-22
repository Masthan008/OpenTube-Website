import { LegalPage, type LegalSection } from '@/components/layout/LegalPage'

const services = [
    {
        name: 'YouTube and YouTube Music',
        gets: 'Your media requests: searches, video and channel IDs, search phrases built from your interests, and your subscribed channel IDs to fetch new uploads.',
        when: 'Whenever you browse or play, and in the background if new-video alerts are on.',
    },
    {
        name: 'Public Nostr Relays (Share Together)',
        gets: 'End-to-end encrypted room payload frames (PBKDF2 / AES-GCM) with random ephemeral Schnorr public keys. Relays cannot decrypt room content or track participant identities.',
        when: 'Only while actively creating, joining, or participating in a Share Together room.',
    },
    {
        name: 'SponsorBlock',
        gets: 'The video ID of what you are playing to fetch community sponsor segments.',
        when: 'When a video plays, if SponsorBlock is enabled in player settings.',
    },
    {
        name: 'DeArrow',
        gets: 'The IDs of videos being displayed, to fetch community titles and thumbnails.',
        when: 'When videos are listed, if DeArrow is enabled.',
    },
    {
        name: 'Return YouTube Dislike',
        gets: 'The ID of the video being opened to display community dislike counts.',
        when: 'When a video details screen opens.',
    },
    {
        name: 'Lyrics Providers',
        gets: 'The song title and artist. Providers include LRCLIB, KuGou, and SimpMusic.',
        when: 'Only when you open or view the synchronized lyrics screen.',
    },
    {
        name: 'Shazam',
        gets: 'An audio fingerprint of what the microphone captures.',
        when: 'Only while actively using the Song Recognition feature.',
    },
    {
        name: 'GitHub',
        gets: 'A version query for the latest OpenTube release.',
        when: 'When OpenTube checks for updates from Settings (GitHub build only).',
    },
]

const permissions = [
    { name: 'Microphone', why: 'Song recognition when you tap the identify button.' },
    { name: 'Notifications', why: 'Active playback controls, download progress, and background room sync.' },
    { name: 'Wi-Fi and Internet', why: 'Streaming audio/video and connecting to Share Together Nostr relays.' },
    { name: 'Storage, Music and Video', why: 'Saving downloaded media and indexing your local audio library.' },
    { name: 'Picture-in-Picture & Display Over Apps', why: 'Floating mini-player and system PiP mode.' },
    { name: 'Ignore Battery Optimization', why: 'Preventing the Android system from killing background audio playback.' },
]

function Rows({ rows }: { rows: { title: string; body: React.ReactNode; note?: string }[] }) {
    return (
        <div className="rounded-2xl border border-border-subtle bg-bg-card divide-y divide-border-subtle">
            {rows.map(row => (
                <div key={row.title} className="grid gap-1 px-5 py-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
                    <p className="font-display text-base font-semibold text-text-primary">{row.title}</p>
                    <div className="text-[15px]">
                        <p>{row.body}</p>
                        {row.note && <p className="mt-1.5 text-[13px] text-text-muted">{row.note}</p>}
                    </div>
                </div>
            ))}
        </div>
    )
}

const sections: LegalSection[] = [
    {
        id: 'on-your-device',
        title: 'On your device',
        content: (
            <>
                <p>OpenTube stores your watch and search history, subscriptions, playlists, downloads, settings, and recommendation weights directly on your phone.</p>
                <ul>
                    <li><strong>Export it</strong> from Settings, or schedule automatic backups to a folder you choose.</li>
                    <li><strong>Share Together rooms</strong> communicate over public Nostr relays with end-to-end PBKDF2/AES-GCM encryption. Rooms are ephemeral and no chat or playback history is stored on any server.</li>
                    <li><strong>Delete it</strong> by clearing data in Android Settings or uninstalling OpenTube.</li>
                </ul>
            </>
        ),
    },
    {
        id: 'what-the-app-sends',
        title: 'What the app sends, and to whom',
        content: (
            <>
                <p>To deliver content, OpenTube communicates directly with YouTube endpoints and the verified services below. OpenTube has no proprietary tracking servers.</p>
                <Rows rows={services.map(s => ({ title: s.name, body: s.gets, note: s.when }))} />
            </>
        ),
    },
    {
        id: 'permissions',
        title: 'Permissions',
        content: (
            <>
                <p>Detailed explanation for each Android permission requested by OpenTube.</p>
                <Rows rows={permissions.map(p => ({ title: p.name, body: p.why }))} />
            </>
        ),
    },
    {
        id: 'telemetry',
        title: 'Analytics and crash reports',
        content: (
            <p>OpenTube contains zero analytics, tracking, or automated telemetry. If an issue occurs, you can report it directly on our <a href="https://github.com/Masthan008/OpenTube/issues" target="_blank" rel="noopener noreferrer">GitHub repository</a>.</p>
        ),
    },
    {
        id: 'changes-and-contact',
        title: 'Changes and contact',
        content: (
            <>
                <p>Any updates to this policy are tracked transparently in the public GitHub repository.</p>
                <p>Questions or security disclosures? Please submit an issue on <a href="https://github.com/Masthan008/OpenTube/issues" target="_blank" rel="noopener noreferrer">GitHub</a>.</p>
            </>
        ),
    },
]

export function PrivacyPolicy() {
    return (
        <LegalPage
            kicker="Privacy Policy"
            title="Your data"
            accent="stays yours."
            updated="21 November 2026"
            intro={<p>OpenTube has no user accounts, no tracking servers, and zero telemetry. Everything you watch, search, or listen to remains solely on your personal device. To stream media, the app interfaces with YouTube and decentralized Nostr relays, outlined in full below.</p>}
            sections={sections}
        />
    )
}

export default PrivacyPolicy

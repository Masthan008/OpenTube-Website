import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Section } from '@/components/layout/Section'
import { FadeIn } from '@/components/ui/TextReveal'
import { cn } from '@/lib/utils'

interface FeatureGroup {
    id: string
    label: string
    lead: string
    screen: { src: string; alt: string; caption: string; width: number; height: number; desktop?: boolean }
    items: { title: string; description: string }[]
}

const groups: FeatureGroup[] = [
    {
        id: 'share-together',
        label: 'Share Together',
        lead: 'Watch videos and listen to music together across cities in real-time.',
        screen: { src: '/screenshots/VideoPlayer.webp', alt: 'OpenTube Share Together Room', caption: 'Decentralized Share Together', width: 575, height: 1280 },
        items: [
            { title: 'Global Relay Mesh', description: 'Rooms connect via public decentralized Nostr relays. No centralized servers, no accounts, and zero metadata tracking.' },
            { title: 'End-to-End Encryption', description: 'Room frames and sync events are cryptographically sealed with PBKDF2 and AES-GCM using your private room key.' },
            { title: 'Cross-Network Sync', description: 'Users in Hyderabad, Chennai, or anywhere in the world watch and listen in sub-second sync.' },
            { title: 'In-Room Live Chat', description: 'Full chat timeline with auto-scrolling, unread markers, and adaptive soft-keyboard IME padding.' },
            { title: 'Floating Reaction Bursts', description: 'Send hearts, fire, and celebration particles that float live across all participant screens.' },
            { title: 'Host DJ Mode vs. Party Mode', description: 'Hosts can lock playback to authoritative DJ Mode or switch to Party Mode so anyone can queue and control tracks.' },
            { title: 'Voice Status & Presence', description: 'Real-time participant presence cards showing who has joined, is speaking, or is listening.' },
            { title: 'Instant Room Codes', description: 'Friendly alphanumeric room codes (OT-XXXX-YYYY) that anyone can enter to join in one tap.' },
        ],
    },
    {
        id: 'origin-island',
        label: 'Origin Island',
        lead: 'Dynamic pill player capsule inspired by Vivo OriginOS and Oppo Island.',
        screen: { src: '/screenshots/MusicPlayer.webp', alt: 'OpenTube Origin Island', caption: 'Origin Island playback capsule', width: 575, height: 1280 },
        items: [
            { title: 'Dynamic Status Capsule', description: 'A sleek pill capsule at the top of your screen that smoothly expands to show track titles, artists, and playback state.' },
            { title: 'One-Tap Quick Controls', description: 'Play, pause, skip, and see live progress without opening the full player sheet.' },
            { title: 'OpenAnimation Physics', description: 'Choreographed spring reveals and fluid Material 3 layout bounds transitions.' },
            { title: 'Non-Intrusive Multitasking', description: 'Browse videos, check comments, or adjust settings while keeping your media state visible at a glance.' },
        ],
    },
    {
        id: 'watch',
        label: 'Watch',
        lead: 'Uninterrupted video playback without intrusive ads or filler.',
        screen: { src: '/screenshots/VideoPlayer.webp', alt: 'The OpenTube video player', caption: 'Video player', width: 575, height: 1280 },
        items: [
            { title: 'Zero Advertisements', description: 'Native InnerTube streaming client skips all video and banner ads automatically.' },
            { title: 'SponsorBlock & DeArrow', description: 'Skips sponsors, intros, and outros, and swaps clickbait titles and thumbnails for community ones.' },
            { title: 'Return YouTube Dislike', description: 'Displays genuine community ratings and dislike counts on every video.' },
            { title: 'Background Play & PiP', description: 'Keep videos playing in Picture-in-Picture or listen with the screen completely off.' },
            { title: 'Offline 4K Downloads', description: 'Save videos and audio for offline viewing up to 4K 60fps AV1 and VP9 with background downloading.' },
            { title: 'Floating Mini Player', description: 'Seamlessly collapses into a compact floating bar or draggable window.' },
            { title: 'Gesture Seeking', description: 'Smooth swipe controls for screen brightness, volume, and precision timeline seeking.' },
            { title: 'Ambient Lighting', description: 'Dynamic soft glow matching video colors around the player frame.' },
        ],
    },
    {
        id: 'listen',
        label: 'Listen',
        lead: 'A dedicated YouTube Music engine inside the same unified app.',
        screen: { src: '/screenshots/Lyrics.webp', alt: 'The OpenTube music player', caption: 'Music & Synced Lyrics', width: 575, height: 1280 },
        items: [
            { title: 'Synchronized Lyrics', description: 'Word-by-word, syllable-timed scrolling lyrics powered by LRCLIB, KuGou, and SimpMusic.' },
            { title: 'Lossless & High Bitrate', description: 'Direct high-bitrate audio streams directly from YouTube Music backend.' },
            { title: 'Parametric Equalizer', description: 'Fine-tune sound quality across frequency bands with customizable gain and Q factor.' },
            { title: 'Shazam Song Recognition', description: 'Identify songs playing in your environment and jump directly to playback.' },
            { title: 'Local Media Library', description: 'Play, sort, and tag your personal offline music files alongside YouTube tracks.' },
            { title: 'Sleep Timer & Discord RPC', description: 'Automatically stop playback after bedtime and broadcast current songs to Discord.' },
        ],
    },
    {
        id: 'privacy',
        label: 'Privacy',
        lead: 'No Google account needed, no telemetry, and 100% on-device.',
        screen: { src: '/screenshots/Library.webp', alt: 'The OpenTube library', caption: 'Library & Customization', width: 575, height: 1280 },
        items: [
            { title: 'No Account Required', description: 'Subscribe to channels, save playlists, and track history without ever signing into a Google account.' },
            { title: 'On-Device Discovery', description: 'Recommendations are computed directly on your phone hardware. Your watch profile never leaves your device.' },
            { title: 'Seamless Migration', description: 'Import subscriptions, history, and playlists from YouTube Takeout, NewPipe, and LibreTube in one tap.' },
            { title: 'Material You & Custom Themes', description: 'Dynamic system wallpaper palette theming plus Catppuccin, AMOLED, and custom color accents.' },
            { title: 'App Verifier Certified', description: 'Signed release APKs can be verified against public release hashes for complete peace of mind.' },
        ],
    },
]

export function Features() {
    const [active, setActive] = useState(0)
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

    const onTabKeyDown = (e: React.KeyboardEvent, index: number) => {
        const keys: Record<string, number> = {
            ArrowRight: (index + 1) % groups.length,
            ArrowLeft: (index - 1 + groups.length) % groups.length,
            Home: 0,
            End: groups.length - 1,
        }
        if (!(e.key in keys)) return
        e.preventDefault()
        setActive(keys[e.key])
        tabRefs.current[keys[e.key]]?.focus()
    }

    return (
        <Section id="features" fullHeight={false} className="bg-bg-primary border-b border-border-subtle py-24 md:py-32">
            <div className="max-w-7xl mx-auto px-4 md:px-8">
                <FadeIn>
                    <div className="mb-12 md:mb-16 max-w-3xl">
                        <p className="kicker mb-4">02 &middot; Features</p>
                        <h2 className="text-4xl md:text-5xl font-semibold tracking-[-0.035em] leading-[1.02] text-text-primary mb-6">
                            Engineered for freedom.
                        </h2>
                        <p className="text-lg text-text-secondary leading-relaxed">
                            Watching, listening, jamming together: every aspect of OpenTube is crafted with
                            privacy, high performance, and fluid Material 3 design at its heart.
                        </p>
                    </div>
                </FadeIn>

                <FadeIn delay={0.05}>
                    <div role="tablist" aria-label="Feature groups" className="flex flex-wrap gap-x-2 border-b border-border-subtle">
                        {groups.map((group, i) => (
                            <button
                                key={group.id}
                                ref={el => { tabRefs.current[i] = el }}
                                id={`features-tab-${group.id}`}
                                type="button"
                                role="tab"
                                aria-selected={active === i}
                                aria-controls={`features-panel-${group.id}`}
                                tabIndex={active === i ? 0 : -1}
                                onClick={() => setActive(i)}
                                onKeyDown={e => onTabKeyDown(e, i)}
                                className={cn(
                                    '-mb-px flex items-baseline gap-2 border-b-2 px-3 md:px-4 pt-2 pb-3.5 font-display text-xl md:text-2xl font-semibold tracking-[-0.02em] transition-colors',
                                    active === i ? 'border-accent-primary text-text-primary' : 'border-transparent text-text-muted hover:text-text-secondary'
                                )}
                            >
                                {group.label}
                                <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-text-muted">{group.items.length}</span>
                            </button>
                        ))}
                    </div>
                </FadeIn>

                {groups.map((group, i) => (
                    <div
                        key={group.id}
                        id={`features-panel-${group.id}`}
                        role="tabpanel"
                        aria-labelledby={`features-tab-${group.id}`}
                        hidden={active !== i}
                        className={cn('grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 pt-10 md:pt-14', active !== i && 'hidden')}
                    >
                        <div className="lg:col-span-7">
                            <p className="font-display text-2xl md:text-[1.75rem] font-semibold tracking-[-0.02em] leading-tight text-text-primary mb-8 max-w-md">
                                {group.lead}
                            </p>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-7">
                                {group.items.map(item => (
                                    <li key={item.title}>
                                        <h3 className="font-sans text-base font-semibold text-text-primary mb-1.5">{item.title}</h3>
                                        <p className="text-sm text-text-secondary leading-relaxed">{item.description}</p>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <figure className={cn('lg:col-span-5 justify-self-center w-full', group.screen.desktop ? 'max-w-2xl lg:self-center' : 'max-w-[270px]')}>
                            <div
                                className={cn(
                                    'bg-[#1a1716] border border-border-subtle shadow-[0_30px_60px_-30px_rgba(0,0,0,0.45)]',
                                    group.screen.desktop ? 'rounded-2xl p-1.5' : 'rounded-[36px] p-[7px]'
                                )}
                            >
                                <img
                                    src={group.screen.src}
                                    alt={group.screen.alt}
                                    width={group.screen.width}
                                    height={group.screen.height}
                                    loading="lazy"
                                    className={cn('block w-full h-auto', group.screen.desktop ? 'rounded-xl' : 'rounded-[29px]')}
                                />
                            </div>
                            <figcaption className="kicker mt-4 text-center">{group.screen.caption}</figcaption>
                        </figure>
                    </div>
                ))}

                <p className="mt-14 md:mt-16 pt-6 border-t border-border-subtle text-sm text-text-secondary">
                    Curious about the on-device discovery algorithm? Read how it works{' '}
                    <Link to="/how-it-works" className="font-semibold text-text-primary underline underline-offset-4 decoration-text-muted hover:decoration-text-primary">here</Link>
                    {' '}or check the release notes on the{' '}
                    <Link to="/changelog" className="font-semibold text-text-primary underline underline-offset-4 decoration-text-muted hover:decoration-text-primary">Changelog</Link>
                    {' '}page.
                </p>
            </div>
        </Section>
    )
}

export default Features

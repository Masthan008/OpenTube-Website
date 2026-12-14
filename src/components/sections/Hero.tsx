import { motion, useReducedMotion } from 'framer-motion'
import { Download, Github, Play } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useStatsState, formatCompact } from '@/lib/useStats'
import { useLatestVersion } from '@/lib/useLatestVersion'
import { isDoomsdayActive } from '@/lib/doomsdayEvent'
import { DoomsdayCountdown } from '@/components/DoomsdayCountdown'

const ease = [0.16, 1, 0.3, 1] as const

const heroScreens = [
    { src: '/screenshots/VideoPlayer.webp', alt: 'OpenTube video player', side: true },
    { src: '/screenshots/Home.webp', alt: 'OpenTube home feed', side: false },
    { src: '/screenshots/MusicPlayer.webp', alt: 'OpenTube music player', side: true },
]

export function Hero() {
    const { stats, failed: statsFailed } = useStatsState()
    const latestVersion = useLatestVersion()
    const reduceMotion = useReducedMotion()
    const doomActive = isDoomsdayActive()

    const proof = [
        { value: stats ? stats.stars.toLocaleString() : '340+', label: 'stars' },
        { value: stats ? formatCompact(stats.downloads) : '18.2k', label: 'downloads' },
        { value: `v${latestVersion}`, label: 'latest release' },
    ]

    return (
        <section
            id="hero"
            className="relative h-[100svh] min-h-[680px] flex flex-col overflow-hidden bg-bg-primary border-b border-border-subtle"
        >
            {doomActive && (
                <img
                    src="/media/doomsday-hero-bg.webp"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-30 mix-blend-screen"
                />
            )}
            <div className="absolute inset-0 hero-glow pointer-events-none" aria-hidden="true" />

            <div className="relative z-10 flex flex-col items-center text-center px-4 md:px-8 pt-24 md:pt-32">
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease }}
                    className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-secondary/80 px-3.5 py-1 text-xs font-semibold tracking-wide text-text-primary mb-4"
                >
                    <span className="w-2 h-2 rounded-full bg-accent-primary animate-pulse" />
                    <span>
                        {doomActive
                            ? `OpenTube v${latestVersion} · Doomsday Limited Edition`
                            : `OpenTube v${latestVersion} Available · Share Together & Origin Island`}
                    </span>
                </motion.div>

                {doomActive && <DoomsdayCountdown />}

                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1, duration: 0.7, ease }}
                    className="text-[clamp(2.75rem,6vw,4.75rem)] font-semibold tracking-[-0.035em] leading-[0.98] text-text-primary mb-6"
                >
                    Watch &amp; listen together,
                    <br />
                    <span className={`whitespace-nowrap font-serif italic font-normal tracking-[-0.01em] ${doomActive ? 'text-accent-primary' : 'text-text-muted'}`}>
                        without limits.
                    </span>
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.18, duration: 0.7, ease }}
                    className="text-base md:text-lg text-text-secondary max-w-2xl mb-8 leading-relaxed"
                >
                    The ultimate open-source YouTube &amp; Music client for Android.
                    Decentralized Share Together watch rooms across the world, Origin Island player pill,
                    zero ads, SponsorBlock, synced lyrics, and on-device discovery.
                </motion.p>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.26, duration: 0.7, ease }}
                    className="flex flex-wrap items-center justify-center gap-3"
                >
                    <Button to="/download" variant="primary" size="md" icon={<Download className="w-4 h-4" />}>
                        Download OpenTube v{latestVersion}
                    </Button>
                    <Button to="/app" variant="secondary" size="md" icon={<Play className="w-4 h-4 text-accent-primary fill-accent-primary" />}>
                        Launch Web App
                    </Button>
                    <Button
                        href="https://github.com/Masthan008/OpenTube"
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="outline"
                        size="md"
                        icon={<Github className="w-4 h-4" />}
                    >
                        Star on GitHub
                    </Button>
                </motion.div>

                {!statsFailed && (
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.34, duration: 0.7, ease }}
                        className="kicker mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1"
                    >
                        {proof.map(item => (
                            <span key={item.label}>
                                <span className="text-text-primary tabular-nums font-semibold">{item.value}</span> {item.label}
                            </span>
                        ))}
                    </motion.p>
                )}
            </div>

            <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 20, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ delay: 0.45, duration: 0.9, ease }}
                className="relative z-10 flex-1 flex justify-center items-start gap-7 mt-12 md:mt-14 px-4"
                aria-hidden="true"
            >
                {heroScreens.map(screen => (
                    <div
                        key={screen.src}
                        className={
                            screen.side
                                ? 'hidden md:block shrink-0 w-[232px] mt-16 rounded-[34px] bg-[#1a1716] p-[7px] border border-border-subtle shadow-[0_30px_60px_-30px_rgba(0,0,0,0.45)]'
                                : 'shrink-0 w-[min(66vw,268px)] rounded-[34px] bg-[#1a1716] p-[7px] border border-border-subtle shadow-[0_30px_60px_-30px_rgba(0,0,0,0.45)]'
                        }
                    >
                        <img
                            src={screen.src}
                            alt={screen.alt}
                            width={575}
                            height={1280}
                            className="block w-full h-auto rounded-[27px]"
                        />
                    </div>
                ))}
            </motion.div>
        </section>
    )
}

export default Hero

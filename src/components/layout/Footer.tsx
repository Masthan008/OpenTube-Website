import { Link } from 'react-router-dom'
import { ArrowRight, Github } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { AFFILIATION_NOTICE } from '@/components/layout/LegalPage'
import { useLatestVersion } from '@/lib/useLatestVersion'
import { isDoomsdayActive } from '@/lib/doomsdayEvent'

interface FooterLink {
    label: string
    href: string
    external?: boolean
}

const columns: { title: string; links: FooterLink[] }[] = [
    {
        title: 'Get OpenTube',
        links: [
            { label: 'Download Android & Desktop', href: '/download' },
            { label: 'Launch Web App', href: '/app' },
            { label: 'Android Releases', href: 'https://github.com/Masthan008/OpenTube/releases', external: true },
            { label: 'Desktop Releases', href: 'https://github.com/Masthan008/OpenTube-Desktop/releases', external: true },
            { label: 'Changelog', href: '/changelog' },
        ],
    },
    {
        title: 'Highlights',
        links: [
            { label: 'Share Together', href: '/#share-together' },
            { label: 'Origin Island', href: '/#origin-island' },
            { label: 'All Features', href: '/#features' },
            { label: 'How it Works', href: '/how-it-works' },
            { label: 'Every Screen', href: '/#showcase' },
        ],
    },
    {
        title: 'Community & Trust',
        links: [
            { label: 'About OpenTube', href: '/about' },
            { label: 'Report an Issue', href: 'https://github.com/Masthan008/OpenTube/issues', external: true },
            { label: 'Security Policy', href: 'https://github.com/Masthan008/OpenTube', external: true },
            { label: 'Privacy Policy', href: '/privacy' },
            { label: 'DMCA Notice', href: '/dmca' },
        ],
    },
]

const socials = [
    { label: 'GitHub', href: 'https://github.com/Masthan008/OpenTube', icon: Github },
]

const RING_CENTER = { x: 560, y: 420 }
const LOGO_HALF = { w: 40, h: 30.5, r: 12 }
const RING_OFFSETS = [56, 128, 200, 272]

function FooterRings({ doomActive }: { doomActive: boolean }) {
    return (
        <svg
            viewBox="0 0 640 480"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 w-[min(92vw,420px)] md:w-[min(52vw,720px)] opacity-[0.14] xl:opacity-100 text-text-primary"
        >
            {RING_OFFSETS.map(d => (
                <rect
                    key={d}
                    x={RING_CENTER.x - LOGO_HALF.w - d}
                    y={RING_CENTER.y - LOGO_HALF.h - d}
                    width={(LOGO_HALF.w + d) * 2}
                    height={(LOGO_HALF.h + d) * 2}
                    rx={LOGO_HALF.r + d}
                    fill="none"
                    stroke={doomActive ? 'var(--accent-primary)' : 'currentColor'}
                    strokeOpacity={doomActive ? 0.35 : 1}
                    strokeWidth={36}
                />
            ))}
            <g transform={`translate(${RING_CENTER.x - 12 * 4} ${RING_CENTER.y - 12.38 * 4}) scale(4)`}>
                <path d="M21.58 7.16C21.33 6.22 20.59 5.48 19.65 5.23C17.96 4.77 12 4.77 12 4.77C12 4.77 6.04 4.77 4.35 5.23C3.41 5.48 2.67 6.22 2.42 7.16C1.96 8.85 1.96 12.38 1.96 12.38C1.96 12.38 1.96 15.91 2.42 17.6C2.67 18.54 3.41 19.28 4.35 19.53C6.04 19.99 12 19.99 12 19.99C12 19.99 17.96 19.99 19.65 19.53C20.59 19.28 21.33 18.54 21.58 17.6C22.04 15.91 22.04 12.38 22.04 12.38C22.04 12.38 22.04 8.85 21.58 7.16Z" fill={doomActive ? '#1D761C' : '#FF0000'} />
                <path d="M10.2 8.6L15.6 11.5C16.2 11.8 16.2 12.2 15.6 12.5L10.2 15.4C9.6 15.7 9.0 15.3 9.0 14.7L9.0 9.3C9.0 8.7 9.6 8.3 10.2 8.6Z" fill="#FFFFFF" />
            </g>
        </svg>
    )
}

function FooterLinkItem({ link }: { link: FooterLink }) {
    const className = 'text-sm text-text-secondary hover:text-text-primary transition-colors'
    if (link.external) {
        return (
            <a href={link.href} target="_blank" rel="noopener noreferrer" className={className}>
                {link.label}
            </a>
        )
    }
    return (
        <Link to={link.href} className={className}>
            {link.label}
        </Link>
    )
}

export function Footer() {
    const latestVersion = useLatestVersion()
    const doomActive = isDoomsdayActive()
    return (
        <footer className="relative bg-bg-card border-t border-border-subtle overflow-hidden">
            <FooterRings doomActive={doomActive} />

            <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 pt-16 md:pt-20 pb-12 md:pb-16">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 md:gap-8 pb-12 border-b border-border-subtle">
                    <div className="lg:col-span-5 space-y-5">
                        <Link to="/" className="inline-flex items-center gap-2.5 group" aria-label="OpenTube home">
                            <img src={doomActive ? '/opentube-doomsday-icon.webp' : '/opentube-icon.svg'} className="w-8 h-8 object-contain transition-transform duration-300 group-hover:scale-110" alt="OpenTube" />
                            <span className="font-display text-2xl font-semibold tracking-[-0.03em] text-text-primary">OpenTube</span>
                        </Link>

                        <p className="text-sm text-text-secondary max-w-sm leading-relaxed">
                            The ultimate open-source YouTube &amp; Music client for Android. Built with Jetpack Compose, Material 3, and decentralized Nostr room sync.
                        </p>

                        <div className="pt-1">
                            <Button
                                to="/download"
                                variant="primary"
                                size="sm"
                                icon={<ArrowRight className="w-4 h-4" />}
                            >
                                Download OpenTube v{latestVersion}
                            </Button>
                        </div>
                    </div>

                    <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
                        {columns.map(col => (
                            <div key={col.title} className="space-y-4">
                                <p className="kicker text-text-primary">{col.title}</p>
                                <ul className="space-y-2.5">
                                    {col.links.map(link => (
                                        <li key={link.label}>
                                            <FooterLinkItem link={link} />
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="pt-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-2xl">
                        <p className="text-xs text-text-muted leading-relaxed">
                            {AFFILIATION_NOTICE}
                        </p>
                        <p className="text-xs text-text-muted">
                            &copy; {new Date().getFullYear()} OpenTube Project &middot; Licensed under GPL-3.0
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {socials.map(item => {
                            const Icon = item.icon
                            return (
                                <a
                                    key={item.label}
                                    href={item.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={item.label}
                                    className="w-9 h-9 grid place-items-center text-text-secondary hover:text-text-primary hover:bg-bg-elevated rounded-xl transition-colors"
                                >
                                    <Icon className="w-4 h-4" />
                                </a>
                            )
                        })}
                    </div>
                </div>
            </div>
        </footer>
    )
}

export default Footer

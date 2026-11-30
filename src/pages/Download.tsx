import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download as DownloadIcon, ShieldCheck } from 'lucide-react'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { FadeIn } from '@/components/ui/TextReveal'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import { dataUrl } from '@/lib/data'

type Flavor = 'github' | 'foss'
type Abi = 'universal' | 'arm64-v8a' | 'armeabi-v7a'

interface AndroidAsset { name: string; url: string; size: number; flavor: Flavor; abi: Abi }

interface Downloads {
    android: { version: string; published: string; release_url: string; checksums_url: string | null; assets: AndroidAsset[] } | null
}

const ABI_LABEL: Record<Abi, string> = {
    universal: 'Universal (Recommended)',
    'arm64-v8a': 'ARM64 (Optimized for 64-bit devices)',
    'armeabi-v7a': 'ARMv7 (Legacy 32-bit devices)',
}

const linkClass = 'font-semibold text-text-primary underline underline-offset-4 decoration-text-muted hover:decoration-text-primary'

function formatSize(bytes: number) {
    return `${(bytes / 1_000_000).toFixed(1)} MB`
}

function formatDate(iso: string) {
    const d = new Date(iso)
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function androidPick(assets: AndroidAsset[], flavor: Flavor, abi: Abi) {
    return assets.find(a => a.flavor === flavor && a.abi === abi) ?? null
}

function Row({ title, detail, href, size, primary }: { title: string; detail?: string; href: string; size?: number; primary?: boolean }) {
    return (
        <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4">
            <div className="min-w-0">
                <p className="font-display text-[17px] font-semibold tracking-[-0.01em] text-text-primary">{title}</p>
                {detail && <p className="text-sm text-text-secondary">{detail}</p>}
            </div>
            <div className="flex items-center gap-4">
                {size !== undefined && <span className="font-mono text-[12px] text-text-muted tabular-nums">{formatSize(size)}</span>}
                <a
                    href={href}
                    className={cn(
                        'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                        primary
                            ? 'bg-text-primary text-bg-primary hover:opacity-90'
                            : 'border border-border-subtle text-text-primary hover:border-text-primary'
                    )}
                >
                    <DownloadIcon className="w-4 h-4" aria-hidden="true" />
                    Download
                </a>
            </div>
        </li>
    )
}

function Group({ title, note, children }: { title: string; note?: React.ReactNode; children: React.ReactNode }) {
    return (
        <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h3 className="text-xl font-semibold tracking-[-0.02em] text-text-primary">{title}</h3>
                {note && <span className="kicker">{note}</span>}
            </div>
            <ul className="rounded-2xl border border-border-subtle bg-bg-card divide-y divide-border-subtle">{children}</ul>
        </div>
    )
}

function SectionHeader({ kicker, title, children }: { kicker: string; title: string; children?: React.ReactNode }) {
    return (
        <div className="mb-8 max-w-2xl">
            <p className="kicker mb-3">{kicker}</p>
            <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.03em] text-text-primary mb-3">{title}</h2>
            {children && <div className="text-text-secondary leading-relaxed space-y-2">{children}</div>}
        </div>
    )
}

const fallbackDownloads: Downloads = {
    android: {
        version: '3.2.2',
        published: '2026-12-01T00:00:00Z',
        release_url: 'https://github.com/Masthan008/OpenTube/releases/tag/v3.2.2',
        checksums_url: null,
        assets: [
            {
                name: 'app-github-universal-release.apk',
                url: 'https://github.com/Masthan008/OpenTube/releases/download/v3.2.2/app-github-universal-release.apk',
                size: 36268192,
                flavor: 'github',
                abi: 'universal'
            },
            {
                name: 'app-github-arm64-v8a-release.apk',
                url: 'https://github.com/Masthan008/OpenTube/releases/download/v3.2.2/app-github-arm64-v8a-release.apk',
                size: 28107689,
                flavor: 'github',
                abi: 'arm64-v8a'
            },
            {
                name: 'app-github-armeabi-v7a-release.apk',
                url: 'https://github.com/Masthan008/OpenTube/releases/download/v3.2.2/app-github-armeabi-v7a-release.apk',
                size: 27090455,
                flavor: 'github',
                abi: 'armeabi-v7a'
            },
            {
                name: 'app-foss-universal-release.apk',
                url: 'https://github.com/Masthan008/OpenTube/releases/download/v3.2.2/app-foss-universal-release.apk',
                size: 36200000,
                flavor: 'foss',
                abi: 'universal'
            },
            {
                name: 'app-foss-arm64-v8a-release.apk',
                url: 'https://github.com/Masthan008/OpenTube/releases/download/v3.2.2/app-foss-arm64-v8a-release.apk',
                size: 28100000,
                flavor: 'foss',
                abi: 'arm64-v8a'
            }
        ]
    }
}

export function Download() {
    const [data, setData] = useState<Downloads>(fallbackDownloads)

    useEffect(() => {
        fetch(dataUrl('downloads.json'))
            .then(res => res.json())
            .then((json: Downloads) => {
                if (json && json.android) {
                    setData(json)
                }
            })
            .catch(() => {})
    }, [])

    const android = data.android
    const primaryAndroid = android ? androidPick(android.assets, 'github', 'universal') : null
    const arm64Android = android ? androidPick(android.assets, 'github', 'arm64-v8a') : null

    return (
        <div className="relative min-h-screen bg-bg-primary text-text-primary flex flex-col">
            <Header />

            <main className="flex-1 w-full pt-32 md:pt-40 pb-24">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <FadeIn>
                        <p className="kicker mb-5">Downloads</p>
                        <h1 className="text-5xl md:text-7xl font-semibold tracking-[-0.035em] leading-[0.98] mb-6">
                            Get OpenTube{' '}
                            <span className="whitespace-nowrap font-serif italic font-normal tracking-[-0.01em] text-text-muted">
                                for Android.
                            </span>
                        </h1>
                        <p className="text-lg text-text-secondary">
                            Includes decentralized Share Together rooms, Origin Island capsule, and background playback.
                        </p>
                    </FadeIn>

                    <FadeIn delay={0.08}>
                        <div className="mt-10 rounded-2xl border-2 border-text-primary p-6 md:p-10">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="inline-flex flex-wrap gap-1 rounded-xl border border-border-subtle p-1" role="group">
                                    <button
                                        type="button"
                                        className="rounded-lg px-3.5 py-1.5 text-sm font-medium bg-text-primary text-bg-primary"
                                    >
                                        Android APK
                                    </button>
                                </div>
                                <span className="kicker">Android 8.0 (Oreo) or newer</span>
                            </div>

                            {android && primaryAndroid && (
                                <div className="mt-8">
                                    <p className="text-text-secondary mb-5">
                                        Version {android.version} &middot; released {formatDate(android.published)} &middot; Official Release
                                    </p>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <Button href={primaryAndroid.url} variant="primary" size="lg" icon={<DownloadIcon className="w-5 h-5" />} iconPosition="left">
                                            Download Universal APK
                                        </Button>
                                        <span className="font-mono text-[13px] text-text-muted">
                                            .apk &middot; {formatSize(primaryAndroid.size)} &middot; Compatible with every Android device
                                        </span>
                                    </div>
                                    {arm64Android && (
                                        <p className="mt-5 text-sm text-text-secondary">
                                            Prefer a smaller build? Most phones can use the{' '}
                                            <a href={arm64Android.url} className={linkClass}>
                                                ARM64-v8a build ({formatSize(arm64Android.size)})
                                            </a>.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </FadeIn>

                    {android && (
                        <section id="github-releases" className="mt-20 md:mt-28 scroll-mt-12">
                            <SectionHeader kicker="Releases" title="All OpenTube Builds & Architectures">
                                <p>
                                    The <strong className="text-text-primary">GitHub build</strong> includes the built-in update notifier.
                                    The <strong className="text-text-primary">FOSS build</strong> contains pure open-source dependencies.
                                    If unsure, download Universal.
                                </p>
                            </SectionHeader>

                            <div className="space-y-10">
                                {(['github', 'foss'] as Flavor[]).map(flavor => (
                                    <Group
                                        key={flavor}
                                        title={`Android · ${flavor === 'github' ? 'Standard GitHub Build' : 'FOSS Build'}`}
                                        note={flavor === 'github' ? `v${android.version} · ${formatDate(android.published)}` : undefined}
                                    >
                                        {(['universal', 'arm64-v8a', 'armeabi-v7a'] as Abi[]).map(abi => {
                                            const asset = androidPick(android.assets, flavor, abi)
                                            if (!asset) return null
                                            const detail = abi === 'universal' ? 'Compatible with all devices' : abi === 'arm64-v8a' ? 'Optimized for 64-bit devices' : 'Legacy 32-bit devices'
                                            return <Row key={abi} title={ABI_LABEL[abi]} detail={detail} href={asset.url} size={asset.size} primary={flavor === 'github' && abi === 'universal'} />
                                        })}
                                    </Group>
                                ))}

                                <p className="text-sm text-text-secondary pt-2">
                                    <a href={android.release_url} target="_blank" rel="noopener noreferrer" className={linkClass}>View full release on GitHub</a>
                                    {' · '}
                                    <Link to="/changelog" className={linkClass}>Read what&apos;s new in v3.2.2</Link>
                                </p>
                            </div>
                        </section>
                    )}

                    <section className="mt-20 md:mt-24 rounded-2xl border border-border-subtle bg-bg-card p-6 md:p-8">
                        <div className="flex items-start gap-4">
                            <div className="p-3 rounded-xl bg-bg-secondary text-text-primary">
                                <ShieldCheck className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-display text-lg font-semibold text-text-primary mb-1">
                                    Signed &amp; Verified Releases
                                </h3>
                                <p className="text-sm text-text-secondary leading-relaxed">
                                    Every OpenTube APK is built and signed deterministically. You can inspect the source code, verify sha256 checksums, and audit the repository anytime at{' '}
                                    <a href="https://github.com/Masthan008/OpenTube" target="_blank" rel="noopener noreferrer" className={linkClass}>
                                        github.com/Masthan008/OpenTube
                                    </a>.
                                </p>
                            </div>
                        </div>
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    )
}

export default Download

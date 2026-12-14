import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Download as DownloadIcon, Monitor, ShieldCheck, Smartphone } from 'lucide-react'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { FadeIn } from '@/components/ui/TextReveal'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import { isDoomsdayActive } from '@/lib/doomsdayEvent'
import { ANDROID_REPO, DESKTOP_REPO, fetchLatestStableRelease, fetchStaticJson, type GitHubRelease } from '@/lib/githubApi'

type PlatformTab = 'android' | 'desktop'
type Flavor = 'github' | 'foss'
type Abi = 'universal' | 'arm64-v8a' | 'armeabi-v7a' | 'x86_64' | 'x86'
type DesktopOs = 'windows' | 'macos' | 'linux'

interface AndroidAsset {
    name: string
    url: string
    size: number
    flavor: Flavor
    abi: Abi
}

interface DesktopAsset {
    name: string
    url: string
    size: number
    os: DesktopOs
    label: string
    detail: string
}

interface Downloads {
    android: {
        version: string
        published: string
        release_url: string
        checksums_url: string | null
        assets: AndroidAsset[]
    } | null
    desktop: {
        version: string
        published: string
        release_url: string
        assets: DesktopAsset[]
    } | null
}

const ABI_LABEL: Record<Abi, string> = {
    universal: 'Universal (Recommended)',
    'arm64-v8a': 'ARM64-v8a (Modern 64-bit Phones)',
    'armeabi-v7a': 'ARMv7 (Legacy 32-bit Phones)',
    x86_64: 'x86_64 (Emulators & Chromebooks)',
    x86: 'x86 (32-bit Emulators)',
}

const DESKTOP_OS_LABEL: Record<DesktopOs, string> = {
    windows: 'Windows (10 & 11)',
    macos: 'macOS (13+)',
    linux: 'Linux (AppImage, .deb, .rpm)',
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

function classifyAndroidAsset(name: string, url: string, size: number): AndroidAsset | null {
    const lower = name.toLowerCase()
    if (!lower.endsWith('.apk') || lower.includes('nightly')) return null
    const flavor: Flavor = lower.includes('foss') ? 'foss' : 'github'
    let abi: Abi = 'universal'
    if (lower.includes('arm64')) abi = 'arm64-v8a'
    else if (lower.includes('armeabi') || lower.includes('armv7')) abi = 'armeabi-v7a'
    else if (lower.includes('x86_64') || lower.includes('x86-64')) abi = 'x86_64'
    else if (lower.includes('x86')) abi = 'x86'
    return { name, url, size, flavor, abi }
}

function classifyDesktopAsset(name: string, url: string, size: number): DesktopAsset | null {
    const lower = name.toLowerCase()
    if (lower.endsWith('.sig') || lower === 'latest.json' || lower.endsWith('.app.tar.gz') || lower.endsWith('.txt')) {
        return null
    }
    if (lower.endsWith('-setup.exe') || lower.endsWith('.msi')) {
        const isArm = lower.includes('arm64') || lower.includes('aarch64')
        return {
            name,
            url,
            size,
            os: 'windows',
            label: isArm ? 'Windows Installer (ARM64)' : 'Windows Installer (x64)',
            detail: isArm ? 'Snapdragon & Windows ARM devices' : 'Standard 64-bit Windows PCs',
        }
    }
    if (lower.endsWith('.dmg')) {
        const isArm = lower.includes('aarch64') || lower.includes('arm64')
        return {
            name,
            url,
            size,
            os: 'macos',
            label: isArm ? 'macOS Apple Silicon (.dmg)' : 'macOS Intel (.dmg)',
            detail: isArm ? 'M1 / M2 / M3 / M4 Macs' : 'Intel x64 Macs',
        }
    }
    if (lower.endsWith('.appimage') || lower.endsWith('.deb') || lower.endsWith('.rpm')) {
        const isArm = lower.includes('arm64') || lower.includes('aarch64')
        const archLabel = isArm ? 'ARM64' : 'x86_64'
        const pkg = lower.endsWith('.appimage') ? 'AppImage' : lower.endsWith('.deb') ? '.deb' : '.rpm'
        return {
            name,
            url,
            size,
            os: 'linux',
            label: `Linux ${pkg} (${archLabel})`,
            detail: pkg === 'AppImage' ? 'Portable universal Linux bundle' : `Native ${pkg} package`,
        }
    }
    return null
}

function mapAndroidRelease(rel: GitHubRelease): Downloads['android'] {
    const assets = rel.assets
        .map(a => classifyAndroidAsset(a.name, a.browser_download_url, a.size))
        .filter((a): a is AndroidAsset => a !== null)
    const checksums = rel.assets.find(a => a.name.toLowerCase() === 'checksums.txt')
    return {
        version: rel.tag_name.replace(/^v/i, ''),
        published: rel.published_at,
        release_url: rel.html_url,
        checksums_url: checksums?.browser_download_url ?? null,
        assets,
    }
}

function mapDesktopRelease(rel: GitHubRelease): Downloads['desktop'] {
    const assets = rel.assets
        .map(a => classifyDesktopAsset(a.name, a.browser_download_url, a.size))
        .filter((a): a is DesktopAsset => a !== null)
    if (assets.length === 0) return null
    return {
        version: rel.tag_name.replace(/^v/i, ''),
        published: rel.published_at,
        release_url: rel.html_url,
        assets,
    }
}

function Row({ title, detail, href, size, primary }: { title: string; detail?: string; href: string; size?: number; primary?: boolean }) {
    return (
        <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4">
            <div className="min-w-0">
                <p className="font-display text-[17px] font-semibold tracking-[-0.01em] text-text-primary">{title}</p>
                {detail && <p className="text-sm text-text-secondary">{detail}</p>}
            </div>
            <div className="flex items-center gap-4">
                {size !== undefined && size > 0 && <span className="font-mono text-[12px] text-text-muted tabular-nums">{formatSize(size)}</span>}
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
        version: '3.2.3',
        published: '2026-12-02T00:00:00Z',
        release_url: `https://github.com/${ANDROID_REPO}/releases/tag/v3.2.3`,
        checksums_url: `https://github.com/${ANDROID_REPO}/releases/download/v3.2.3/checksums.txt`,
        assets: [
            {
                name: 'opentube.apk',
                url: `https://github.com/${ANDROID_REPO}/releases/download/v3.2.3/opentube.apk`,
                size: 39500000,
                flavor: 'github',
                abi: 'universal',
            },
            {
                name: 'opentube-arm64-v8a.apk',
                url: `https://github.com/${ANDROID_REPO}/releases/download/v3.2.3/opentube-arm64-v8a.apk`,
                size: 33200000,
                flavor: 'github',
                abi: 'arm64-v8a',
            },
            {
                name: 'opentube-armeabi-v7a.apk',
                url: `https://github.com/${ANDROID_REPO}/releases/download/v3.2.3/opentube-armeabi-v7a.apk`,
                size: 31400000,
                flavor: 'github',
                abi: 'armeabi-v7a',
            },
            {
                name: 'opentube-foss.apk',
                url: `https://github.com/${ANDROID_REPO}/releases/download/v3.2.3/opentube-foss.apk`,
                size: 39200000,
                flavor: 'foss',
                abi: 'universal',
            },
            {
                name: 'opentube-foss-arm64-v8a.apk',
                url: `https://github.com/${ANDROID_REPO}/releases/download/v3.2.3/opentube-foss-arm64-v8a.apk`,
                size: 33000000,
                flavor: 'foss',
                abi: 'arm64-v8a',
            },
        ],
    },
    desktop: null,
}

export function Download() {
    const [tab, setTab] = useState<PlatformTab>('android')
    const [data, setData] = useState<Downloads>(fallbackDownloads)

    useEffect(() => {
        let active = true
        async function load() {
            const [androidRel, desktopRel, staticData] = await Promise.all([
                fetchLatestStableRelease(ANDROID_REPO),
                fetchLatestStableRelease(DESKTOP_REPO),
                fetchStaticJson<Downloads>('downloads.json'),
            ])
            if (!active) return

            const android = androidRel ? mapAndroidRelease(androidRel) : (staticData?.android ?? fallbackDownloads.android)
            const desktop = desktopRel ? mapDesktopRelease(desktopRel) : (staticData?.desktop ?? null)
            setData({ android, desktop })
        }
        void load()
        return () => { active = false }
    }, [])

    const android = data.android
    const desktop = data.desktop
    const primaryAndroid = android ? (androidPick(android.assets, 'github', 'universal') ?? android.assets[0] ?? null) : null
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
                                {tab === 'android' ? 'for Android.' : 'for Desktop.'}
                            </span>
                        </h1>
                        <p className="text-lg text-text-secondary">
                            Includes decentralized Share Together rooms, Origin Island capsule, and background playback — synced directly from GitHub Releases.
                        </p>
                        {isDoomsdayActive() && (
                            <div className="mt-6 rounded-xl border border-accent-primary/40 bg-bg-card px-4 py-3 text-sm text-text-secondary">
                                <span className="font-mono text-xs uppercase tracking-wider text-accent-primary font-semibold mr-2">
                                    Doomsday Event (Dec 18 – Dec 23):
                                </span>
                                Android builds include the limited-edition Doomsday theme, custom icon, and launch animation — automatically reverting to classic Blue on Dec 24 (or switch anytime in Theme settings).
                            </div>
                        )}
                    </FadeIn>

                    <FadeIn delay={0.08}>
                        <div className="mt-10 rounded-2xl border-2 border-text-primary p-6 md:p-10">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="inline-flex flex-wrap gap-1 rounded-xl border border-border-subtle p-1" role="group" aria-label="Platform">
                                    <button
                                        type="button"
                                        onClick={() => setTab('android')}
                                        className={cn(
                                            'inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
                                            tab === 'android' ? 'bg-text-primary text-bg-primary' : 'text-text-secondary hover:text-text-primary'
                                        )}
                                    >
                                        <Smartphone className="w-4 h-4" />
                                        Android APK
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setTab('desktop')}
                                        className={cn(
                                            'inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
                                            tab === 'desktop' ? 'bg-text-primary text-bg-primary' : 'text-text-secondary hover:text-text-primary'
                                        )}
                                    >
                                        <Monitor className="w-4 h-4" />
                                        Desktop (Win / Mac / Linux)
                                    </button>
                                </div>
                                <span className="kicker">
                                    {tab === 'android' ? 'Android 8.0 (Oreo) or newer' : 'Windows 10+ · macOS 13+ · Linux'}
                                </span>
                            </div>

                            {tab === 'android' && android && primaryAndroid && (
                                <div className="mt-8">
                                    <p className="text-text-secondary mb-5">
                                        Version {android.version} &middot; released {formatDate(android.published)} &middot; Official Release
                                    </p>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <Button href={primaryAndroid.url} variant="primary" size="lg" icon={<DownloadIcon className="w-5 h-5" />} iconPosition="left">
                                            Download Universal APK
                                        </Button>
                                        <span className="font-mono text-[13px] text-text-muted">
                                            {primaryAndroid.name} &middot; {formatSize(primaryAndroid.size)} &middot; Compatible with every Android device
                                        </span>
                                    </div>
                                    {arm64Android && (
                                        <p className="mt-5 text-sm text-text-secondary">
                                            Prefer a smaller build? Most modern phones can use the{' '}
                                            <a href={arm64Android.url} className={linkClass}>
                                                ARM64-v8a build ({formatSize(arm64Android.size)})
                                            </a>.
                                        </p>
                                    )}
                                </div>
                            )}

                            {tab === 'desktop' && (
                                <div className="mt-8">
                                    {desktop ? (
                                        <>
                                            <p className="text-text-secondary mb-5">
                                                Version {desktop.version} &middot; released {formatDate(desktop.published)} &middot; OpenTube Desktop
                                            </p>
                                            <div className="flex flex-wrap items-center gap-3">
                                                <Button
                                                    href={desktop.assets[0]?.url ?? desktop.release_url}
                                                    variant="primary"
                                                    size="lg"
                                                    icon={<DownloadIcon className="w-5 h-5" />}
                                                    iconPosition="left"
                                                >
                                                    Download {desktop.assets[0]?.label ?? 'Desktop Installer'}
                                                </Button>
                                                <a
                                                    href={desktop.release_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className={linkClass}
                                                >
                                                    View all installers on GitHub
                                                </a>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="space-y-4">
                                            <p className="text-text-secondary leading-relaxed">
                                                OpenTube Desktop installers are published directly from{' '}
                                                <a
                                                    href={`https://github.com/${DESKTOP_REPO}/releases`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className={linkClass}
                                                >
                                                    {DESKTOP_REPO}
                                                </a>. Check GitHub Releases or Actions for the latest build.
                                            </p>
                                            <Button
                                                href={`https://github.com/${DESKTOP_REPO}/releases`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                variant="primary"
                                                size="md"
                                                icon={<ArrowUpRight className="w-4 h-4" />}
                                            >
                                                Open Desktop Releases
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </FadeIn>

                    {tab === 'android' && android && (
                        <section id="github-releases" className="mt-20 md:mt-28 scroll-mt-12">
                            <SectionHeader kicker="Releases" title="All OpenTube Builds & Architectures">
                                <p>
                                    The <strong className="text-text-primary">GitHub build</strong> includes the built-in update notifier.
                                    The <strong className="text-text-primary">FOSS build</strong> contains pure open-source dependencies.
                                    If unsure, download Universal (<code className="text-xs">opentube.apk</code>).
                                </p>
                            </SectionHeader>

                            <div className="space-y-10">
                                {(['github', 'foss'] as Flavor[]).map(flavor => {
                                    const flavorAssets = android.assets.filter(a => a.flavor === flavor)
                                    if (flavorAssets.length === 0) return null
                                    return (
                                        <Group
                                            key={flavor}
                                            title={`Android · ${flavor === 'github' ? 'Standard GitHub Build' : 'FOSS Build'}`}
                                            note={`v${android.version} · ${formatDate(android.published)}`}
                                        >
                                            {(['universal', 'arm64-v8a', 'armeabi-v7a', 'x86_64', 'x86'] as Abi[]).map(abi => {
                                                const asset = androidPick(android.assets, flavor, abi)
                                                if (!asset) return null
                                                const detail = abi === 'universal' ? 'Compatible with all devices' : ABI_LABEL[abi]
                                                return (
                                                    <Row
                                                        key={asset.name}
                                                        title={ABI_LABEL[abi]}
                                                        detail={`${asset.name} · ${detail}`}
                                                        href={asset.url}
                                                        size={asset.size}
                                                        primary={flavor === 'github' && abi === 'universal'}
                                                    />
                                                )
                                            })}
                                        </Group>
                                    )
                                })}

                                <p className="text-sm text-text-secondary pt-2 flex flex-wrap gap-x-4 gap-y-2">
                                    <a href={android.release_url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                                        View full release on GitHub
                                    </a>
                                    {android.checksums_url && (
                                        <>
                                            <span>&middot;</span>
                                            <a href={android.checksums_url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                                                SHA-256 Checksums
                                            </a>
                                        </>
                                    )}
                                    <span>&middot;</span>
                                    <Link to="/changelog" className={linkClass}>
                                        Read what&apos;s new in v{android.version}
                                    </Link>
                                </p>
                            </div>
                        </section>
                    )}

                    {tab === 'desktop' && desktop && (
                        <section id="desktop-releases" className="mt-20 md:mt-28 scroll-mt-12">
                            <SectionHeader kicker="Desktop Releases" title="All OpenTube Desktop Packages">
                                <p>
                                    Signed packages with automatic signature-verified updates from{' '}
                                    <a href={`https://github.com/${DESKTOP_REPO}`} target="_blank" rel="noopener noreferrer" className={linkClass}>
                                        {DESKTOP_REPO}
                                    </a>.
                                </p>
                            </SectionHeader>

                            <div className="space-y-10">
                                {(['windows', 'macos', 'linux'] as DesktopOs[]).map(os => {
                                    const osAssets = desktop.assets.filter(a => a.os === os)
                                    if (osAssets.length === 0) return null
                                    return (
                                        <Group key={os} title={DESKTOP_OS_LABEL[os]} note={`v${desktop.version}`}>
                                            {osAssets.map(asset => (
                                                <Row
                                                    key={asset.name}
                                                    title={asset.label}
                                                    detail={`${asset.name} · ${asset.detail}`}
                                                    href={asset.url}
                                                    size={asset.size}
                                                />
                                            ))}
                                        </Group>
                                    )
                                })}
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
                                    Every OpenTube APK and Desktop package is built deterministically on GitHub Actions and signed with our persistent release keys.
                                    You can inspect the source code, verify SHA-256 checksums, and audit every release anytime at{' '}
                                    <a href={`https://github.com/${ANDROID_REPO}`} target="_blank" rel="noopener noreferrer" className={linkClass}>
                                        github.com/{ANDROID_REPO}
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

import { useEffect, useState } from 'react'
import { ArrowUpRight, Github } from 'lucide-react'
import { Section } from '@/components/layout/Section'
import { FadeIn } from '@/components/ui/TextReveal'
import { Button } from '@/components/ui/Button'
import { ANDROID_REPO, DESKTOP_REPO, WEBSITE_REPO, fetchGitHubContributors } from '@/lib/githubApi'
import { dataUrl } from '@/lib/data'

const communityLinks = [
    {
        title: 'Star on GitHub',
        description: 'Follow releases and help others discover OpenTube.',
        href: `https://github.com/${ANDROID_REPO}`,
    },
    {
        title: 'Report an issue',
        description: 'Found a bug or playback problem? Open an issue on GitHub.',
        href: `https://github.com/${ANDROID_REPO}/issues`,
    },
    {
        title: 'Suggest a feature',
        description: 'Propose new improvements for Android, Desktop, or Web.',
        href: `https://github.com/${ANDROID_REPO}/issues/new`,
    },
    {
        title: 'Contribute code',
        description: 'Explore Android, Desktop, and Web source repositories.',
        href: `https://github.com/${ANDROID_REPO}`,
    },
]

const repos = [
    { name: 'OpenTube Android', repo: ANDROID_REPO, description: 'Native Kotlin & Jetpack Compose client' },
    { name: 'OpenTube Desktop', repo: DESKTOP_REPO, description: 'Cross-platform Tauri 2 + Rust player' },
    { name: 'OpenTube Website & Web', repo: WEBSITE_REPO, description: 'Landing site & instant web player' },
]

function useContributorCount() {
    const [count, setCount] = useState<number | null>(null)

    useEffect(() => {
        let active = true
        Promise.all([
            fetchGitHubContributors(ANDROID_REPO),
            fetchGitHubContributors(DESKTOP_REPO),
            fetchGitHubContributors(WEBSITE_REPO),
        ]).then(([android, desktop, web]) => {
            if (!active) return
            const logins = new Set<string>()
            for (const list of [android, desktop, web]) {
                list?.forEach(c => logins.add(c.login.toLowerCase()))
            }
            if (logins.size > 0) {
                setCount(logins.size)
                return
            }
            fetch(dataUrl('contributors.json'))
                .then(res => res.json())
                .then(data => {
                    if (active && Array.isArray(data?.contributors)) {
                        setCount(data.contributors.length)
                    }
                })
                .catch(() => {})
        })
        return () => { active = false }
    }, [])

    return count
}

export function Support() {
    const contributorCount = useContributorCount()

    return (
        <Section id="support" fullHeight={false} className="py-24 md:py-32 bg-bg-secondary border-b border-border-subtle">
            <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                <FadeIn className="lg:col-span-5">
                    <p className="kicker mb-4">05 &middot; Open Source</p>
                    <h2 className="text-4xl md:text-5xl font-semibold tracking-[-0.035em] leading-[1.02] text-text-primary mb-6">
                        Free forever.{' '}
                        <span className="whitespace-nowrap font-serif italic font-normal tracking-[-0.01em] text-text-muted">Built in public.</span>
                    </h2>
                    <p className="text-lg text-text-secondary leading-relaxed">
                        OpenTube is 100% free and open-source under GPL-3.0 — with no ads, no paywalls, and no donations required.
                        Your feedback, stars, and pull requests move every release forward.
                    </p>
                    {contributorCount !== null && (
                        <p className="kicker mt-6 flex flex-wrap gap-x-5 gap-y-1">
                            <span>
                                <span className="text-text-primary">{contributorCount}</span>{' '}
                                {contributorCount === 1 ? 'contributor' : 'contributors'} across the ecosystem
                            </span>
                        </p>
                    )}
                    <div className="mt-6">
                        <Button
                            href={`https://github.com/${ANDROID_REPO}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="primary"
                            size="md"
                            icon={<Github className="w-4 h-4" />}
                            iconPosition="left"
                        >
                            View on GitHub
                        </Button>
                    </div>
                </FadeIn>

                <FadeIn delay={0.1} className="lg:col-span-7 flex flex-col gap-4">
                    <div className="rounded-2xl border-2 border-text-primary bg-bg-primary p-6 md:p-8">
                        <p className="kicker mb-3">Repositories</p>
                        <h3 className="text-2xl font-semibold tracking-[-0.02em] text-text-primary mb-4">Connected OpenTube GitHub</h3>
                        <ul className="divide-y divide-border-subtle">
                            {repos.map(item => (
                                <li key={item.repo}>
                                    <a
                                        href={`https://github.com/${item.repo}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group flex items-center justify-between gap-4 py-3.5 text-left hover:opacity-80 transition-opacity"
                                    >
                                        <div>
                                            <p className="font-display text-[17px] font-semibold tracking-[-0.01em] text-text-primary">{item.name}</p>
                                            <p className="text-sm text-text-secondary">{item.repo} &middot; {item.description}</p>
                                        </div>
                                        <ArrowUpRight className="w-4 h-4 shrink-0 text-text-muted group-hover:text-text-primary transition-colors" aria-hidden="true" />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="rounded-2xl border border-border-subtle bg-bg-primary p-2">
                        <p className="kicker px-4 pt-3 pb-1">Get Involved</p>
                        <ul>
                            {communityLinks.map(link => (
                                <li key={link.title}>
                                    <a
                                        href={link.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 rounded-xl px-4 py-3.5 hover:bg-bg-secondary transition-colors"
                                    >
                                        <span className="font-display text-[17px] font-semibold tracking-[-0.01em] text-text-primary">{link.title}</span>
                                        <ArrowUpRight className="row-span-2 w-4 h-4 text-text-muted group-hover:text-text-primary transition-colors" aria-hidden="true" />
                                        <span className="text-sm text-text-secondary">{link.description}</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                </FadeIn>
            </div>
        </Section>
    )
}

export default Support

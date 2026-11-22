import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { FadeIn } from '@/components/ui/TextReveal'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import { dataUrl } from '@/lib/data'

interface Owner {
    login: string
    name: string | null
    bio: string | null
    avatar_url: string
    html_url: string
    followers: number
    public_repos: number
}

interface Repo {
    id: string
    label: string
    repo: string
    url: string
}

interface Contributor {
    login: string
    avatar_url: string
    html_url: string
    contributions: number
    repos: string[]
}

interface ContributorsData {
    owner: Owner
    repos: Repo[]
    contributors: Contributor[]
}

const fallbackOwner: Owner = {
    login: 'Masthan008',
    name: 'Masthan',
    bio: 'Lead Maintainer of OpenTube — privacy-first YouTube & Music client',
    avatar_url: 'https://github.com/Masthan008.png',
    html_url: 'https://github.com/Masthan008',
    followers: 48,
    public_repos: 20,
}

function sizedAvatar(url: string, size: number) {
    return `${url}${url.includes('?') ? '&' : '?'}s=${size}`
}

export function About() {
    const [data, setData] = useState<ContributorsData | null>(null)
    const [filter, setFilter] = useState('all')

    useEffect(() => {
        fetch(dataUrl('contributors.json'))
            .then(res => res.json())
            .then((json: ContributorsData) => {
                if (json && Array.isArray(json.contributors)) setData(json)
            })
            .catch(() => { })
    }, [])

    const owner = data?.owner ?? fallbackOwner
    const repos = data?.repos ?? [
        { id: 'opentube', label: 'OpenTube (Android)', repo: 'Masthan008/OpenTube', url: 'https://github.com/Masthan008/OpenTube' }
    ]
    const contributors = data?.contributors ?? [
        { login: 'Masthan008', avatar_url: 'https://github.com/Masthan008.png', html_url: 'https://github.com/Masthan008', contributions: 185, repos: ['opentube'] }
    ]
    const shown = filter === 'all' ? contributors : contributors.filter(c => c.repos.includes(filter))

    const tabs = [
        { id: 'all', label: 'All', count: contributors.length },
        ...repos.map(r => ({ id: r.id, label: r.label, count: contributors.filter(c => c.repos.includes(r.id)).length })),
    ]

    return (
        <div className="relative min-h-screen bg-bg-primary text-text-primary flex flex-col">
            <Header />

            <main className="flex-1 w-full pt-32 md:pt-40 pb-24">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <FadeIn>
                        <p className="kicker mb-5">About</p>
                        <h1 className="text-5xl md:text-7xl font-semibold tracking-[-0.035em] leading-[0.98] mb-6">
                            Why OpenTube{' '}
                            <span className="whitespace-nowrap font-serif italic font-normal tracking-[-0.01em] text-text-muted">exists.</span>
                        </h1>
                        <p className="text-lg md:text-xl text-text-secondary leading-relaxed max-w-3xl">
                            OpenTube was created to empower users with true media freedom. We believe you should be able to watch,
                            listen, and share music and videos with your friends across cities without mandatory accounts, intrusive surveillance,
                            or corporate gatekeeping.
                        </p>
                    </FadeIn>

                    <FadeIn delay={0.1}>
                        <div className="mt-16 md:mt-24 grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 py-12 md:py-16 border-t border-border-subtle">
                            <div>
                                <p className="kicker mb-3">Mission</p>
                                <h2 className="text-2xl md:text-3xl font-semibold tracking-[-0.02em] mb-4">Empowering the Listener</h2>
                                <p className="text-text-secondary leading-relaxed">
                                    To build a completely private, high-fidelity media client that puts the user in control.
                                    Synchronized decentralized rooms, origin island notifications, and zero tracking.
                                </p>
                            </div>
                            <div>
                                <p className="kicker mb-3">Open Source</p>
                                <h2 className="text-2xl md:text-3xl font-semibold tracking-[-0.02em] mb-4">Built in the Open</h2>
                                <p className="text-text-secondary leading-relaxed">
                                    OpenTube is 100% open-source under the GPL-3.0 license. Anyone can inspect, build, and verify
                                    the application directly from source code.
                                </p>
                            </div>
                        </div>
                    </FadeIn>

                    <FadeIn delay={0.05}>
                        <section className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 py-12 md:py-16 border-t border-border-subtle">
                            <div className="md:col-span-4">
                                <p className="kicker mb-3">Owner &amp; Maintainer</p>
                                <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.035em] leading-tight">
                                    The person{' '}
                                    <span className="whitespace-nowrap font-serif italic font-normal tracking-[-0.01em] text-text-muted">behind it.</span>
                                </h2>
                            </div>

                            <div className="md:col-span-8">
                                <div className="rounded-2xl border-2 border-text-primary p-6 md:p-8 flex flex-col sm:flex-row gap-6 sm:items-center">
                                    <img
                                        src={sizedAvatar(owner.avatar_url, 192)}
                                        alt={`${owner.name ?? owner.login}'s GitHub avatar`}
                                        width={96}
                                        height={96}
                                        className="w-24 h-24 rounded-full bg-bg-elevated ring-1 ring-border-subtle shrink-0 object-cover"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-display text-3xl font-semibold tracking-[-0.025em] leading-none">
                                            {owner.name ?? owner.login}
                                        </p>
                                        <p className="kicker mt-2">@{owner.login}</p>
                                        {owner.bio && <p className="mt-4 text-text-secondary leading-relaxed">{owner.bio}</p>}
                                        {owner.followers > 0 && (
                                            <p className="kicker mt-4 flex flex-wrap gap-x-5 gap-y-1">
                                                <span><span className="text-text-primary">{owner.followers}</span> followers</span>
                                                <span><span className="text-text-primary">{owner.public_repos}</span> public repos</span>
                                            </p>
                                        )}
                                    </div>
                                    <Button
                                        href={owner.html_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        variant="primary"
                                        size="sm"
                                        className="self-start sm:self-center shrink-0 px-5 py-2.5"
                                        icon={<ArrowUpRight className="w-4 h-4" />}
                                    >
                                        GitHub
                                    </Button>
                                </div>
                            </div>
                        </section>
                    </FadeIn>

                    <section className="py-12 md:py-16 border-t border-border-subtle">
                        <FadeIn>
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 mb-10">
                                <div className="md:col-span-4">
                                    <p className="kicker mb-3">Contributors</p>
                                    <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.03em] leading-tight">
                                        People who helped{' '}
                                        <span className="whitespace-nowrap font-serif italic font-normal tracking-[-0.01em] text-text-muted">build OpenTube.</span>
                                    </h2>
                                </div>
                                <div className="md:col-span-8 flex flex-col gap-6">
                                    <p className="text-text-secondary leading-relaxed max-w-xl">
                                        Code, translations, and architectural testing across the Android app and documentation.
                                    </p>
                                    {repos.length > 0 && (
                                        <div className="inline-flex flex-wrap self-start gap-1 rounded-xl border border-border-subtle p-1" role="group" aria-label="Filter by project">
                                            {tabs.map(tab => (
                                                <button
                                                    key={tab.id}
                                                    type="button"
                                                    aria-pressed={filter === tab.id}
                                                    onClick={() => setFilter(tab.id)}
                                                    className={cn(
                                                        'flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                                                        filter === tab.id ? 'bg-text-primary text-bg-primary' : 'text-text-secondary hover:text-text-primary'
                                                    )}
                                                >
                                                    {tab.label}
                                                    <span className={cn('font-mono text-[11px] tabular-nums', filter === tab.id ? 'opacity-70' : 'text-text-muted')}>
                                                        {tab.count}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </FadeIn>

                        <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-x-4 gap-y-7">
                            {shown.map(person => (
                                <li key={person.login}>
                                    <a
                                        href={person.html_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group flex flex-col items-center text-center gap-2"
                                    >
                                        <img
                                            src={sizedAvatar(person.avatar_url, 128)}
                                            alt={person.login}
                                            width={64}
                                            height={64}
                                            loading="lazy"
                                            className="w-16 h-16 rounded-full bg-bg-elevated ring-1 ring-border-subtle transition-transform duration-200 group-hover:scale-105 object-cover"
                                        />
                                        <span className="font-mono text-xs text-text-secondary group-hover:text-text-primary transition-colors truncate max-w-[5.5rem]">
                                            @{person.login}
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    )
}

export default About

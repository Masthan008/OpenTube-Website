import { useEffect, useState } from 'react'
import {
    ANDROID_REPO,
    DESKTOP_REPO,
    fetchGitHubContributors,
    fetchGitHubReleases,
    fetchGitHubRepo,
    fetchStaticJson,
} from '@/lib/githubApi'

export interface Stats {
    stars: number
    downloads: number
    contributors: number
}

let cache: Stats | null = null
let failed = false
let pending: Promise<Stats | null> | null = null

function load(): Promise<Stats | null> {
    if (!pending) {
        pending = (async () => {
            const [androidRepo, desktopRepo, androidReleases, desktopReleases, androidContributors, desktopContributors, fallback] =
                await Promise.all([
                    fetchGitHubRepo(ANDROID_REPO),
                    fetchGitHubRepo(DESKTOP_REPO),
                    fetchGitHubReleases(ANDROID_REPO, 30),
                    fetchGitHubReleases(DESKTOP_REPO, 20),
                    fetchGitHubContributors(ANDROID_REPO),
                    fetchGitHubContributors(DESKTOP_REPO),
                    fetchStaticJson<Stats>('stats.json'),
                ])

            if (!androidRepo && !desktopRepo) {
                if (fallback) {
                    cache = {
                        stars: Number(fallback.stars) || 0,
                        downloads: Number(fallback.downloads) || 0,
                        contributors: Number(fallback.contributors) || 0,
                    }
                    return cache
                }
                failed = true
                return null
            }

            const stars = (androidRepo?.stargazers_count ?? 0) + (desktopRepo?.stargazers_count ?? 0)
            const releaseDownloads = [...(androidReleases ?? []), ...(desktopReleases ?? [])]
                .flatMap(rel => rel.assets ?? [])
                .reduce((sum, asset) => sum + (asset.download_count || 0), 0)

            const contributorLogins = new Set<string>()
            for (const c of [...(androidContributors ?? []), ...(desktopContributors ?? [])]) {
                contributorLogins.add(c.login.toLowerCase())
            }

            cache = {
                stars,
                downloads: releaseDownloads > 0 ? releaseDownloads : (Number(fallback?.downloads) || 0),
                contributors: contributorLogins.size > 0 ? contributorLogins.size : (Number(fallback?.contributors) || 1),
            }
            return cache
        })()
    }
    return pending
}

export function useStatsState() {
    const [state, setState] = useState({ stats: cache, failed })

    useEffect(() => {
        if (cache || failed) return
        let active = true
        load().then(stats => { if (active) setState({ stats, failed: !stats }) })
        return () => { active = false }
    }, [])

    return state
}

export function useStats() {
    return useStatsState().stats
}

export function formatCompact(n: number) {
    return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : n.toString()
}

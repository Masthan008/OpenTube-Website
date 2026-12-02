import { dataUrl } from '@/lib/data'

export const ANDROID_REPO = 'Masthan008/OpenTube'
export const DESKTOP_REPO = 'Masthan008/OpenTube-Desktop'
export const WEBSITE_REPO = 'Masthan008/OpenTube-Website'
export const OFFICIAL_WEBSITE_URL = 'https://open-tube-website.vercel.app/'

const CACHE_TTL_MS = 10 * 60 * 1000
const MEMORY_CACHE = new Map<string, { ts: number; data: unknown }>()

async function fetchJsonCached<T>(key: string, url: string): Promise<T | null> {
    const now = Date.now()
    const mem = MEMORY_CACHE.get(key)
    if (mem && now - mem.ts < CACHE_TTL_MS) {
        return mem.data as T
    }

    try {
        const raw = sessionStorage.getItem(`ot_gh_${key}`)
        if (raw) {
            const parsed = JSON.parse(raw) as { ts: number; data: T }
            if (now - parsed.ts < CACHE_TTL_MS) {
                MEMORY_CACHE.set(key, parsed)
                return parsed.data
            }
        }
    } catch {
        /* sessionStorage unavailable */
    }

    try {
        const res = await fetch(url, {
            headers: { Accept: 'application/vnd.github+json' },
        })
        if (!res.ok) return null
        const data = (await res.json()) as T
        const entry = { ts: now, data }
        MEMORY_CACHE.set(key, entry)
        try {
            sessionStorage.setItem(`ot_gh_${key}`, JSON.stringify(entry))
        } catch {
            /* quota or storage unavailable */
        }
        return data
    } catch {
        return null
    }
}

export interface GitHubAsset {
    name: string
    browser_download_url: string
    size: number
    download_count: number
}

export interface GitHubRelease {
    id: number
    tag_name: string
    name: string
    body: string | null
    prerelease: boolean
    draft: boolean
    published_at: string
    html_url: string
    assets: GitHubAsset[]
}

export interface GitHubRepoInfo {
    full_name: string
    stargazers_count: number
    forks_count: number
    open_issues_count: number
    html_url: string
    description: string | null
}

export interface GitHubContributor {
    login: string
    avatar_url: string
    html_url: string
    contributions: number
    type?: string
}

export interface GitHubUser {
    login: string
    name: string | null
    bio: string | null
    avatar_url: string
    html_url: string
    followers: number
    public_repos: number
}

export async function fetchGitHubReleases(repo: string, perPage = 20): Promise<GitHubRelease[] | null> {
    const data = await fetchJsonCached<GitHubRelease[]>(
        `releases_${repo}_${perPage}`,
        `https://api.github.com/repos/${repo}/releases?per_page=${perPage}`,
    )
    if (!Array.isArray(data)) return null
    return data.filter(r => !r.draft && r.tag_name.toLowerCase() !== 'nightly')
}

export async function fetchLatestStableRelease(repo: string): Promise<GitHubRelease | null> {
    const releases = await fetchGitHubReleases(repo, 10)
    if (!releases || releases.length === 0) return null
    return releases.find(r => !r.prerelease) ?? releases[0]
}

export async function fetchGitHubRepo(repo: string): Promise<GitHubRepoInfo | null> {
    return fetchJsonCached<GitHubRepoInfo>(`repo_${repo}`, `https://api.github.com/repos/${repo}`)
}

export async function fetchGitHubContributors(repo: string): Promise<GitHubContributor[] | null> {
    const data = await fetchJsonCached<GitHubContributor[]>(
        `contributors_${repo}`,
        `https://api.github.com/repos/${repo}/contributors?per_page=50`,
    )
    return Array.isArray(data) ? data.filter(c => c.type !== 'Bot') : null
}

export async function fetchGitHubUser(username: string): Promise<GitHubUser | null> {
    return fetchJsonCached<GitHubUser>(`user_${username}`, `https://api.github.com/users/${username}`)
}

export async function fetchStaticJson<T>(file: string): Promise<T | null> {
    try {
        const res = await fetch(dataUrl(file))
        if (!res.ok) return null
        return (await res.json()) as T
    } catch {
        return null
    }
}

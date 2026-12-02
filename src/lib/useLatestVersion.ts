import { useEffect, useState } from 'react'
import { ANDROID_REPO, DESKTOP_REPO, fetchLatestStableRelease, fetchStaticJson } from '@/lib/githubApi'

export interface LatestVersions {
    android: string
    desktop: string | null
}

const DEFAULT_ANDROID_VERSION = '3.2.3'
let cache: LatestVersions | null = null
let pending: Promise<LatestVersions> | null = null

function cleanVersion(raw: string | undefined | null): string | null {
    if (!raw) return null
    const cleaned = raw.trim().replace(/^v/i, '')
    return /^\d+\.\d+\.\d+/.test(cleaned) ? cleaned : null
}

function load(): Promise<LatestVersions> {
    if (!pending) {
        pending = (async () => {
            const [androidRel, desktopRel] = await Promise.all([
                fetchLatestStableRelease(ANDROID_REPO),
                fetchLatestStableRelease(DESKTOP_REPO),
            ])

            let android = cleanVersion(androidRel?.tag_name)
            let desktop = cleanVersion(desktopRel?.tag_name)

            if (!android) {
                const staticDownloads = await fetchStaticJson<{ android?: { version?: string }; desktop?: { version?: string } | null }>('downloads.json')
                android = cleanVersion(staticDownloads?.android?.version)
                if (!desktop) {
                    desktop = cleanVersion(staticDownloads?.desktop?.version)
                }
            }

            cache = {
                android: android ?? DEFAULT_ANDROID_VERSION,
                desktop,
            }
            return cache
        })()
    }
    return pending
}

export function useLatestVersions(): LatestVersions {
    const [versions, setVersions] = useState<LatestVersions>(
        cache ?? { android: DEFAULT_ANDROID_VERSION, desktop: null },
    )

    useEffect(() => {
        if (cache) return
        let active = true
        load().then(v => {
            if (active) setVersions(v)
        })
        return () => { active = false }
    }, [])

    return versions
}

export function useLatestVersion(): string {
    return useLatestVersions().android
}

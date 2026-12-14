export const DOOMSDAY_END_YEAR = 2026
export const DOOMSDAY_END_MONTH = 12
export const DOOMSDAY_END_DAY = 23

/**
 * Temporary Dec 18th Doomsday event window: active through Dec 23, 2026 inclusive,
 * then automatically reverts website theme & splash to normal starting Dec 24.
 */
export function isDoomsdayActive(now: Date = new Date()): boolean {
    const year = now.getFullYear()
    const month = now.getMonth() + 1
    const day = now.getDate()
    if (year < DOOMSDAY_END_YEAR) return true
    if (year > DOOMSDAY_END_YEAR) return false
    if (month < DOOMSDAY_END_MONTH) return true
    if (month > DOOMSDAY_END_MONTH) return false
    return day <= DOOMSDAY_END_DAY
}

const WEB_PLAYER_PREFIXES = ['/app', '/web', '/player']

/**
 * Applies only on official marketing/download website pages, never on the /app Web Player.
 */
export function isOfficialWebsiteRoute(pathname: string): boolean {
    return !WEB_PLAYER_PREFIXES.some(
        prefix => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
}

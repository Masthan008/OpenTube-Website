import { useEffect, useState } from 'react'

// Launch date: December 18, 2026 00:00 local time
const LAUNCH_TARGET_MS = new Date(2026, 11, 18, 0, 0, 0).getTime()

interface TimeLeft {
    days: number
    hours: number
    minutes: number
    seconds: number
    launched: boolean
}

function getTimeLeft(nowMs: number): TimeLeft {
    const diff = LAUNCH_TARGET_MS - nowMs
    if (diff <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0, launched: true }
    }
    const totalSeconds = Math.floor(diff / 1000)
    return {
        days: Math.floor(totalSeconds / 86400),
        hours: Math.floor((totalSeconds % 86400) / 3600),
        minutes: Math.floor((totalSeconds % 3600) / 60),
        seconds: totalSeconds % 60,
        launched: false,
    }
}

const pad2 = (n: number) => String(n).padStart(2, '0')

export function DoomsdayCountdown() {
    const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => getTimeLeft(Date.now()))

    useEffect(() => {
        const id = window.setInterval(() => {
            setTimeLeft(getTimeLeft(Date.now()))
        }, 1000)
        return () => window.clearInterval(id)
    }, [])

    if (timeLeft.launched) {
        return (
            <div className="mb-5 inline-flex items-center gap-2.5 rounded-xl border border-accent-primary/35 bg-bg-card/90 px-4 py-2 font-mono text-xs tracking-[0.16em] uppercase text-accent-primary">
                <span className="h-2 w-2 rounded-full bg-accent-primary animate-pulse" />
                <span>Doomsday Event Live · Active Through Dec 23</span>
            </div>
        )
    }

    return (
        <div
            className="mb-6 inline-flex items-center gap-3 sm:gap-4 rounded-xl border border-accent-primary/35 bg-bg-card/90 px-4 py-2 font-mono text-xs sm:text-sm tracking-wider"
            aria-label="Countdown to Doomsday launch"
        >
            <span className="text-[10px] uppercase tracking-[0.2em] text-accent-primary font-semibold hidden sm:inline">
                Launch Clock
            </span>
            <span className="flex items-center gap-1.5 tabular-nums font-bold text-text-primary">
                <span>{pad2(timeLeft.days)}</span>
                <span className="text-accent-primary">:</span>
                <span>{pad2(timeLeft.hours)}</span>
                <span className="text-accent-primary">:</span>
                <span>{pad2(timeLeft.minutes)}</span>
                <span className="text-accent-primary">:</span>
                <span className="text-accent-primary">{pad2(timeLeft.seconds)}</span>
            </span>
        </div>
    )
}

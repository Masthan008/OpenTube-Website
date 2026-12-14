import { useEffect, useRef, useState } from 'react'

const SPLASH_STORAGE_KEY = 'opentube-doomsday-splash-seen'
const WATCHDOG_MS = 10500

interface DoomsdaySplashProps {
    onComplete: () => void
}

export function DoomsdaySplash({ onComplete }: DoomsdaySplashProps) {
    const videoRef = useRef<HTMLVideoElement | null>(null)
    const [exiting, setExiting] = useState(false)
    const doneRef = useRef(false)

    const finish = () => {
        if (doneRef.current) return
        doneRef.current = true
        try {
            sessionStorage.setItem(SPLASH_STORAGE_KEY, '1')
        } catch {
            // sessionStorage unavailable
        }
        setExiting(true)
        window.setTimeout(onComplete, 350)
    }

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            finish()
            return
        }

        const prevOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'

        const video = videoRef.current
        if (video) {
            video.play().catch(() => {
                window.setTimeout(finish, 400)
            })
        }

        const watchdog = window.setTimeout(finish, WATCHDOG_MS)
        return () => {
            window.clearTimeout(watchdog)
            document.body.style.overflow = prevOverflow
        }
    }, [])

    return (
        <div
            className={`fixed inset-0 z-[100] bg-[#050606] transition-opacity duration-[350ms] ${
                exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
            aria-label="OpenTube Doomsday Splash"
        >
            <video
                ref={videoRef}
                src="/media/doomsday-splash.mp4"
                autoPlay
                muted
                playsInline
                preload="auto"
                onEnded={finish}
                onError={finish}
                className="w-full h-full object-contain md:object-cover select-none"
            />
            <div className="pointer-events-none fixed bottom-6 left-5 z-[101] hidden sm:flex items-center gap-2 rounded-full border border-[#2E9E3B]/35 bg-black/70 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-[#E8ECE7]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2E9E3B] animate-pulse" />
                <span>OpenTube · Doomsday Edition</span>
            </div>
            <button
                type="button"
                onClick={finish}
                className="fixed bottom-6 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-[101] rounded-full border border-[#2E9E3B]/50 bg-black/75 px-5 py-2 font-mono text-xs uppercase tracking-[0.2em] text-[#E8ECE7] hover:bg-[#1D761C] hover:border-[#2E9E3B] hover:text-white transition-colors"
            >
                Skip Intro →
            </button>
        </div>
    )
}

export function shouldPlayDoomsdaySplash(): boolean {
    try {
        return sessionStorage.getItem(SPLASH_STORAGE_KEY) !== '1'
    } catch {
        return true
    }
}

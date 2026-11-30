// Global declaration for YouTube IFrame API
declare global {
    interface Window {
        YT: any
        onYouTubeIframeAPIReady: (() => void) | undefined
    }
}

export type PlayerStateString = 'unstarted' | 'ended' | 'playing' | 'paused' | 'buffering' | 'cued'

export interface YouTubePlayerCallbacks {
    onReady?: () => void
    onStateChange?: (state: PlayerStateString) => void
    onProgress?: (currentTime: number, duration: number) => void
    onError?: (code: number, message: string) => void
}

let apiPromise: Promise<any> | null = null

/**
 * Loads the YouTube IFrame API script once and resolves when window.YT is ready.
 */
export function loadYouTubeIframeAPI(): Promise<any> {
    if (typeof window === 'undefined') {
        return Promise.reject(new Error('Window not available'))
    }

    if (window.YT && window.YT.Player) {
        return Promise.resolve(window.YT)
    }

    if (apiPromise) {
        return apiPromise
    }

    apiPromise = new Promise((resolve, reject) => {
        const existingScript = document.getElementById('opentube-yt-iframe-api')
        if (!existingScript) {
            const script = document.createElement('script')
            script.id = 'opentube-yt-iframe-api'
            script.src = 'https://www.youtube.com/iframe_api'
            script.async = true
            script.onerror = () => reject(new Error('Failed to load YouTube IFrame API'))
            document.head.appendChild(script)
        }

        const previousCallback = window.onYouTubeIframeAPIReady
        window.onYouTubeIframeAPIReady = () => {
            if (previousCallback) previousCallback()
            resolve(window.YT)
        }

        // Check if YT became available while setting up
        if (window.YT && window.YT.Player) {
            resolve(window.YT)
        }
    })

    return apiPromise
}

export class YouTubePlayerBridge {
    private player: any = null
    private isReady = false
    private progressInterval: any = null
    private callbacks: YouTubePlayerCallbacks = {}
    private currentVideoId: string | null = null
    private pendingPlay = false

    constructor(callbacks: YouTubePlayerCallbacks = {}) {
        this.callbacks = callbacks
    }

    public async mount(containerId: string, initialVideoId: string, autoPlay = false): Promise<void> {
        this.currentVideoId = initialVideoId
        this.pendingPlay = autoPlay
        const YT = await loadYouTubeIframeAPI()

        return new Promise((resolve) => {
            if (this.player) {
                try {
                    this.player.destroy()
                } catch {
                    // Ignore destroy error
                }
            }

            this.player = new YT.Player(containerId, {
                videoId: initialVideoId,
                host: 'https://www.youtube-nocookie.com',
                playerVars: {
                    autoplay: autoPlay ? 1 : 0,
                    controls: 0, // Clean OpenTube transport controls
                    enablejsapi: 1,
                    fs: 0,
                    iv_load_policy: 3,
                    modestbranding: 1,
                    playsinline: 1,
                    rel: 0,
                },
                events: {
                    onReady: (event: any) => {
                        this.isReady = true
                        this.callbacks.onReady?.()
                        this.startProgressPolling()
                        if (this.pendingPlay) {
                            this.pendingPlay = false
                            try {
                                event.target.playVideo()
                            } catch {
                                // Ignore
                            }
                        }
                        resolve()
                    },
                    onStateChange: (event: any) => {
                        const stateStr = this.mapPlayerState(event.data)
                        this.callbacks.onStateChange?.(stateStr)
                    },
                    onError: (event: any) => {
                        const code = Number(event.data)
                        let message = 'Playback error occurred'
                        if (code === 150 || code === 101) {
                            message = 'Playback restricted in embedded player by creator'
                        } else if (code === 100) {
                            message = 'Video not found or removed'
                        } else if (code === 2) {
                            message = 'Invalid video ID parameter'
                        } else if (code === 5) {
                            message = 'HTML5 player rendering error'
                        }
                        this.callbacks.onError?.(code, message)
                    },
                },
            })
        })
    }

    private mapPlayerState(stateNum: number): PlayerStateString {
        switch (stateNum) {
            case 0:
                return 'ended'
            case 1:
                return 'playing'
            case 2:
                return 'paused'
            case 3:
                return 'buffering'
            case 5:
                return 'cued'
            default:
                return 'unstarted'
        }
    }

    private startProgressPolling() {
        if (this.progressInterval) {
            clearInterval(this.progressInterval)
        }
        this.progressInterval = setInterval(() => {
            if (!this.player || !this.isReady) return
            try {
                const currentTime = this.player.getCurrentTime?.() || 0
                const duration = this.player.getDuration?.() || 0
                this.callbacks.onProgress?.(currentTime, duration)
            } catch {
                // Ignore transient polling error
            }
        }, 250)
    }

    public loadVideo(videoId: string, autoPlay = true): void {
        this.currentVideoId = videoId
        if (!this.player || !this.isReady) {
            this.pendingPlay = autoPlay
            return
        }
        try {
            if (autoPlay) {
                this.player.loadVideoById(videoId)
            } else {
                this.player.cueVideoById(videoId)
            }
        } catch {
            this.pendingPlay = autoPlay
        }
    }

    public play(): void {
        if (!this.player || !this.isReady) {
            this.pendingPlay = true
            return
        }
        try {
            this.player.playVideo()
        } catch {
            this.pendingPlay = true
        }
    }

    public pause(): void {
        this.pendingPlay = false
        if (!this.player || !this.isReady) return
        try {
            this.player.pauseVideo()
        } catch {
            // Ignore
        }
    }

    public seekTo(seconds: number, allowSeekAhead = true): void {
        if (!this.player || !this.isReady) return
        try {
            this.player.seekTo(seconds, allowSeekAhead)
        } catch {
            // Ignore
        }
    }

    public setVolume(volume: number): void {
        if (!this.player || !this.isReady) return
        try {
            const clamped = Math.max(0, Math.min(100, Math.round(volume)))
            if (clamped > 0 && typeof this.player.unMute === 'function') {
                this.player.unMute()
            }
            this.player.setVolume(clamped)
        } catch {
            // Ignore
        }
    }

    public setMuted(muted: boolean): void {
        if (!this.player || !this.isReady) return
        try {
            if (muted) {
                if (typeof this.player.mute === 'function') this.player.mute()
            } else {
                if (typeof this.player.unMute === 'function') this.player.unMute()
            }
        } catch {
            // Ignore
        }
    }

    public setPlaybackRate(rate: number): void {
        if (!this.player || !this.isReady) return
        try {
            this.player.setPlaybackRate(rate)
        } catch {
            // Ignore
        }
    }

    public getCurrentVideoId(): string | null {
        return this.currentVideoId
    }

    public getCurrentTime(): number {
        if (!this.player || !this.isReady) return 0
        try {
            return this.player.getCurrentTime() || 0
        } catch {
            return 0
        }
    }

    public getDuration(): number {
        if (!this.player || !this.isReady) return 0
        try {
            return this.player.getDuration() || 0
        } catch {
            return 0
        }
    }

    public destroy(): void {
        if (this.progressInterval) {
            clearInterval(this.progressInterval)
            this.progressInterval = null
        }
        if (this.player) {
            try {
                this.player.destroy()
            } catch {
                // Ignore
            }
            this.player = null
        }
        this.isReady = false
    }
}

import { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
    Play,
    Pause,
    SkipBack,
    SkipForward,
    Volume,
    Volume1,
    Volume2,
    VolumeX,
    Maximize,
    Maximize2,
    Minimize,
    Minimize2,
    Search,
    Compass,
    Music,
    Users,
    Bookmark,
    Heart,
    Send,
    Disc3,
    ArrowLeft,
    Sparkles,
    Trash2,
    Moon,
    Sliders,
    Tv,
    QrCode,
    Check,
    Copy,
    X,
    Clock,
    Repeat,
    Repeat1,
    Shuffle,
    ListMusic,
    Loader2,
    ExternalLink,
    AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
    PlayableItem,
    SAMPLE_FEED_ITEMS,
    LyricLine,
} from '@/lib/webPlayerStore'
import {
    searchYouTube,
    fetchTrendingVideos,
    fetchTrendingMusic,
    fetchCategoryFeed,
    fetchRelatedVideos,
} from '@/lib/youtubeWebService'
import { YouTubePlayerBridge } from '@/lib/youtubePlayerBridge'
import { fetchLyrics } from '@/lib/lyricsService'
import { useShareTogetherRoom } from '@/lib/useShareTogetherRoom'

type TabType = 'home' | 'music' | 'share-together' | 'library'
type RepeatMode = 'off' | 'all' | 'one'

export function WebApp() {
    // Current Active Tab & Feed
    const [activeTab, setActiveTab] = useState<TabType>(() => new URLSearchParams(window.location.search).has('room') ? 'share-together' : 'home')
    const [searchQuery, setSearchQuery] = useState('')
    const [activeCategory, setActiveCategory] = useState('All')
    const [feedItems, setFeedItems] = useState<PlayableItem[]>(SAMPLE_FEED_ITEMS)
    const [isLoadingFeed, setIsLoadingFeed] = useState(false)

    // Player State
    const [currentTrack, setCurrentTrack] = useState<PlayableItem>(SAMPLE_FEED_ITEMS[0])
    const [isPlaying, setIsPlaying] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(currentTrack.durationSeconds)
    const [volume, setVolume] = useState(85)
    const [isMuted, setIsMuted] = useState(false)
    const [playbackRate, setPlaybackRate] = useState(1)
    const [showLyrics, setShowLyrics] = useState(false)
    const [showTheater, setShowTheater] = useState(false)
    const [isFullscreen, setIsFullscreen] = useState(false)
    const videoContainerRef = useRef<HTMLDivElement>(null)
    const [showQueue, setShowQueue] = useState(false)
    const [repeatMode, setRepeatMode] = useState<RepeatMode>('off')
    const [isShuffle, setIsShuffle] = useState(false)
    const [queue, setQueue] = useState<PlayableItem[]>([])
    const [isUserScrubbing, setIsUserScrubbing] = useState(false)
    const [playbackError, setPlaybackError] = useState<string | null>(null)

    // Lyrics State
    const [lyrics, setLyrics] = useState<LyricLine[]>([])
    const [isLoadingLyrics, setIsLoadingLyrics] = useState(false)
    const lyricsContainerRef = useRef<HTMLDivElement>(null)

    // YouTube Bridge Ref
    const bridgeRef = useRef<YouTubePlayerBridge | null>(null)
    const bridgeMountedRef = useRef(false)

    // Library State (persisted in localStorage)
    const [favorites, setFavorites] = useState<string[]>(() => {
        try {
            return JSON.parse(localStorage.getItem('opentube_web_favorites') || '["dQw4w9WgXcQ"]')
        } catch {
            return ['dQw4w9WgXcQ']
        }
    })
    const [history, setHistory] = useState<PlayableItem[]>(() => {
        try {
            return JSON.parse(localStorage.getItem('opentube_web_history') || '[]')
        } catch {
            return []
        }
    })

    // Share Together State
    const [inputRoomCode, setInputRoomCode] = useState(() => new URLSearchParams(window.location.search).get('room') ?? '')
    const [roomNickname, setRoomNickname] = useState('You')
    const { room, reactions: floatingReactions, createRoom, joinRoom, leaveRoom, sendChat, sendReaction: sendRoomReaction, setControlMode, broadcastMediaState } = useShareTogetherRoom()
    const isInRoom = Boolean(room.roomCode)
    const roomCode = room.roomCode ?? ''
    const chatMessages = room.messages.map((message) => ({ id: message.id, sender: message.senderName, text: message.text, timestamp: new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), isSelf: message.senderId === room.memberId }))
    const [newChatText, setNewChatText] = useState('')

    // Sleep Timer State
    const [sleepTimerMode, setSleepTimerMode] = useState<'off' | '15' | '30' | '45' | '60' | 'end_of_track'>('off')
    const [sleepTimerRemaining, setSleepTimerRemaining] = useState<number | null>(null)
    const [showSleepTimerModal, setShowSleepTimerModal] = useState(false)

    // Audio Enhancements State
    const [skipSilence, setSkipSilence] = useState(false)
    const [volumeNormalization, setVolumeNormalization] = useState(true)
    const [showAudioSettingsModal, setShowAudioSettingsModal] = useState(false)

    // Device Connect / QR Modal State
    const [showConnectModal, setShowConnectModal] = useState(false)
    const [copiedRoomLink, setCopiedRoomLink] = useState(false)

    // Autoplay / Next Track Handler
    const handlePlayNext = useCallback(() => {
        setPlaybackError(null)

        if (repeatMode === 'one') {
            bridgeRef.current?.seekTo(0)
            bridgeRef.current?.play()
            return
        }

        if (queue.length > 0) {
            const [nextItem, ...remainingQueue] = queue
            setQueue(remainingQueue)
            handlePlayTrack(nextItem)
            return
        }

        // Pick next track from current feed
        const currentIndex = feedItems.findIndex((item) => item.id === currentTrack.id)
        if (currentIndex !== -1 && currentIndex + 1 < feedItems.length) {
            handlePlayTrack(feedItems[currentIndex + 1])
        } else if (repeatMode === 'all' && feedItems.length > 0) {
            handlePlayTrack(feedItems[0])
        } else {
            // Autoplay related videos
            fetchRelatedVideos(currentTrack.id).then((related) => {
                if (related.length > 0) {
                    handlePlayTrack(related[0])
                }
            })
        }
    }, [queue, feedItems, currentTrack, repeatMode])

    // Previous Track Handler
    const handlePlayPrev = () => {
        setPlaybackError(null)
        if (currentTime > 4) {
            bridgeRef.current?.seekTo(0)
            setCurrentTime(0)
            return
        }
        if (history.length > 1) {
            const previousTrack = history[1]
            handlePlayTrack(previousTrack)
        }
    }

    // Initialize YouTube Player Bridge on mount
    useEffect(() => {
        if (bridgeMountedRef.current) return
        bridgeMountedRef.current = true

        const bridge = new YouTubePlayerBridge({
            onReady: () => {
                bridge.setVolume(isMuted ? 0 : volume)
                bridge.setPlaybackRate(playbackRate)
            },
            onStateChange: (state) => {
                if (state === 'playing') {
                    setIsPlaying(true)
                    setPlaybackError(null)
                } else if (state === 'paused') {
                    setIsPlaying(false)
                } else if (state === 'ended') {
                    handlePlayNext()
                }
            },
            onProgress: (time, dur) => {
                if (!isUserScrubbing) {
                    setCurrentTime(time)
                }
                if (dur > 0) {
                    setDuration(dur)
                }
            },
            onError: (code, message) => {
                console.warn('YouTube Player reported error:', code, message)
                if (code === 150 || code === 101) {
                    setPlaybackError('Creator restricted embedded playback. Skipping to next song...')
                    setTimeout(() => {
                        handlePlayNext()
                    }, 3000)
                } else {
                    setPlaybackError(message)
                }
            },
        })

        bridgeRef.current = bridge
        bridge.mount('opentube-yt-iframe', currentTrack.id, false)

        return () => {
            bridge.destroy()
            bridgeRef.current = null
            bridgeMountedRef.current = false
        }
    }, [])

    // Fetch initial feed based on active tab
    useEffect(() => {
        let isMounted = true
        setIsLoadingFeed(true)

        if (activeTab === 'home') {
            fetchTrendingVideos()
                .then((items) => {
                    if (isMounted) setFeedItems(items)
                })
                .finally(() => {
                    if (isMounted) setIsLoadingFeed(false)
                })
        } else if (activeTab === 'music') {
            fetchTrendingMusic()
                .then((items) => {
                    if (isMounted) setFeedItems(items)
                })
                .finally(() => {
                    if (isMounted) setIsLoadingFeed(false)
                })
        } else {
            setIsLoadingFeed(false)
        }

        return () => {
            isMounted = false
        }
    }, [activeTab])

    // Live search with 350ms debounce
    useEffect(() => {
        if (!searchQuery.trim()) {
            return
        }

        const timer = setTimeout(() => {
            setIsLoadingFeed(true)
            searchYouTube(searchQuery, activeTab === 'music' ? 'music' : 'video')
                .then((results) => {
                    setFeedItems(results)
                })
                .finally(() => {
                    setIsLoadingFeed(false)
                })
        }, 350)

        return () => clearTimeout(timer)
    }, [searchQuery, activeTab])

    // Category click handler
    const handleCategorySelect = (category: string) => {
        setActiveCategory(category)
        setIsLoadingFeed(true)

        fetchCategoryFeed(category)
            .then((items) => {
                setFeedItems(items)
            })
            .finally(() => {
                setIsLoadingFeed(false)
            })
    }

    const publishCurrentMedia = (item: PlayableItem, positionSeconds: number, playing: boolean) =>
        broadcastMediaState({
            mediaId: item.id,
            title: item.title,
            subtitle: item.channel,
            thumbnailUrl: item.thumbnail,
            positionMs: Math.round(positionSeconds * 1000),
            durationMs: Math.round((item.durationSeconds || 210) * 1000),
            isPlaying: playing,
            playbackSpeed: playbackRate,
            isMusic: item.type === 'music',
            isLocal: false,
            streamUrl: '',
            timestamp: Date.now(),
        })

    const latestMediaRef = useRef({ item: currentTrack, position: currentTime, isPlaying })
    latestMediaRef.current = { item: currentTrack, position: currentTime, isPlaying }

    useEffect(() => {
        if (!room.roomCode || !room.isHost) return
        const timer = window.setInterval(() => {
            const latest = latestMediaRef.current
            void publishCurrentMedia(latest.item, latest.position, latest.isPlaying)
        }, 1200)
        return () => window.clearInterval(timer)
    }, [room.roomCode, room.isHost, broadcastMediaState, playbackRate])

    // Play Track Handler
    const handlePlayTrack = (item: PlayableItem) => {
        setPlaybackError(null)
        setCurrentTrack(item)
        setIsPlaying(true)
        setCurrentTime(0)
        setDuration(item.durationSeconds || 210)

        if (bridgeRef.current) {
            bridgeRef.current.loadVideo(item.id, true)
        }
        void broadcastMediaState({
            mediaId: item.id,
            title: item.title,
            subtitle: item.channel,
            thumbnailUrl: item.thumbnail,
            positionMs: 0,
            durationMs: (item.durationSeconds || 210) * 1000,
            isPlaying: true,
            playbackSpeed: playbackRate,
            isMusic: item.type === 'music',
            isLocal: false,
            streamUrl: '',
            timestamp: Date.now(),
        })

        // Update history
        setHistory((prev) => {
            const filtered = prev.filter((h) => h.id !== item.id)
            const updated = [item, ...filtered].slice(0, 50)
            try {
                localStorage.setItem('opentube_web_history', JSON.stringify(updated))
            } catch {
                // ignore
            }
            return updated
        })

        // Fetch Synchronized Lyrics
        setIsLoadingLyrics(true)
        fetchLyrics(item.id, item.title, item.channel)
            .then((syncedLines) => {
                setLyrics(syncedLines)
            })
            .catch(() => {
                setLyrics([])
            })
            .finally(() => {
                setIsLoadingLyrics(false)
            })
    }

    // Toggle Play / Pause
    const handleTogglePlay = () => {
        if (!bridgeRef.current) return
        if (isPlaying) {
            bridgeRef.current.pause()
            setIsPlaying(false)
            void publishCurrentMedia(currentTrack, currentTime, false)
        } else {
            bridgeRef.current.play()
            setIsPlaying(true)
            void publishCurrentMedia(currentTrack, currentTime, true)
        }
    }

    // Timeline Scrubber handlers
    const handleScrubChange = (newSec: number) => {
        setIsUserScrubbing(true)
        setCurrentTime(newSec)
    }

    const handleScrubCommit = (newSec: number) => {
        setIsUserScrubbing(false)
        setCurrentTime(newSec)
        bridgeRef.current?.seekTo(newSec, true)
        void publishCurrentMedia(currentTrack, newSec, isPlaying)
    }

    useEffect(() => {
        const remote = room.remoteMedia
        if (!remote || !room.roomCode || room.remoteMediaSenderId === room.memberId || !remote.mediaId) return
        const seconds = Math.max(0, remote.positionMs / 1000)
        if (currentTrack.id !== remote.mediaId) {
            const item = feedItems.find((candidate) => candidate.id === remote.mediaId) ?? {
                id: remote.mediaId,
                title: remote.title,
                channel: remote.subtitle,
                thumbnail: remote.thumbnailUrl,
                duration: '',
                durationSeconds: Math.max(1, Math.round(remote.durationMs / 1000)),
                views: '',
                published: '',
                type: remote.isMusic ? 'music' as const : 'video' as const,
            }
            handlePlayTrack(item)
            bridgeRef.current?.seekTo(seconds, true)
        } else if (Math.abs(currentTime - seconds) > 1.5) {
            bridgeRef.current?.seekTo(seconds, true)
        }
        setCurrentTime(seconds)
        setIsPlaying(remote.isPlaying)
        if (remote.isPlaying) bridgeRef.current?.play()
        else bridgeRef.current?.pause()
    }, [room.remoteMedia, room.remoteMediaSenderId, room.roomCode, room.memberId, currentTrack.id, currentTime, feedItems])

    // Volume change
    const handleVolumeChange = (newVol: number) => {
        setVolume(newVol)
        setIsMuted(false)
        bridgeRef.current?.setVolume(newVol)
    }

    const handleToggleMute = () => {
        const nextMuted = !isMuted
        setIsMuted(nextMuted)
        bridgeRef.current?.setMuted(nextMuted)
    }

    // Fullscreen Toggle
    const handleToggleFullscreen = useCallback(() => {
        const el = videoContainerRef.current
        if (!el) return
        if (!document.fullscreenElement) {
            el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {})
        } else {
            document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {})
        }
    }, [])

    useEffect(() => {
        const onFullscreenChange = () => {
            setIsFullscreen(Boolean(document.fullscreenElement))
        }
        document.addEventListener('fullscreenchange', onFullscreenChange)
        return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
    }, [])

    // Global keyboard shortcuts (Space: play/pause, F: fullscreen, M: mute, Arrows: seek/volume)
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
                return
            }
            if (e.code === 'Space') {
                e.preventDefault()
                handleTogglePlay()
            } else if (e.code === 'KeyF') {
                e.preventDefault()
                handleToggleFullscreen()
            } else if (e.code === 'KeyM') {
                e.preventDefault()
                handleToggleMute()
            } else if (e.code === 'ArrowUp') {
                e.preventDefault()
                handleVolumeChange(Math.min(100, volume + 5))
            } else if (e.code === 'ArrowDown') {
                e.preventDefault()
                handleVolumeChange(Math.max(0, volume - 5))
            } else if (e.code === 'ArrowLeft') {
                e.preventDefault()
                const newT = Math.max(0, currentTime - 5)
                setCurrentTime(newT)
                bridgeRef.current?.seekTo(newT, true)
            } else if (e.code === 'ArrowRight') {
                e.preventDefault()
                const newT = Math.min(duration, currentTime + 5)
                setCurrentTime(newT)
                bridgeRef.current?.seekTo(newT, true)
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [handleToggleFullscreen, handleTogglePlay, isPlaying, volume, currentTime, duration, isMuted])

    // Playback rate cycle
    const handleCyclePlaybackRate = () => {
        const rates = [0.75, 1, 1.25, 1.5, 2]
        const nextIdx = (rates.indexOf(playbackRate) + 1) % rates.length
        const nextRate = rates[nextIdx]
        setPlaybackRate(nextRate)
        bridgeRef.current?.setPlaybackRate(nextRate)
    }

    // Favorites toggle
    const toggleFavorite = (id: string) => {
        setFavorites((prev) => {
            const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
            try {
                localStorage.setItem('opentube_web_favorites', JSON.stringify(next))
            } catch {
                // ignore
            }
            return next
        })
    }

    // Formatting
    const formatSeconds = (sec: number) => {
        if (!sec || isNaN(sec) || sec <= 0) return '0:00'
        const mins = Math.floor(sec / 60)
        const remSec = Math.floor(sec % 60)
        return `${mins}:${remSec < 10 ? '0' : ''}${remSec}`
    }

    // Sleep Timer countdown & gentle volume fade-out
    useEffect(() => {
        if (!isPlaying || sleepTimerRemaining === null) return
        const interval = setInterval(() => {
            setSleepTimerRemaining((prev) => {
                if (prev === null) return null
                if (prev <= 1) {
                    bridgeRef.current?.pause()
                    setIsPlaying(false)
                    setSleepTimerMode('off')
                    return null
                }
                if (prev <= 15) {
                    const faded = Math.max(10, Math.floor(volume * 0.85))
                    setVolume(faded)
                    bridgeRef.current?.setVolume(faded)
                }
                return prev - 1
            })
        }, 1000)
        return () => clearInterval(interval)
    }, [isPlaying, sleepTimerRemaining, volume])

    // End of track timer trigger
    useEffect(() => {
        if (isPlaying && sleepTimerMode === 'end_of_track' && currentTime >= duration - 1 && duration > 0) {
            bridgeRef.current?.pause()
            setIsPlaying(false)
            setSleepTimerMode('off')
            setSleepTimerRemaining(null)
        }
    }, [isPlaying, sleepTimerMode, currentTime, duration])

    const setSleepTimer = (mode: 'off' | '15' | '30' | '45' | '60' | 'end_of_track') => {
        setSleepTimerMode(mode)
        if (mode === 'off') {
            setSleepTimerRemaining(null)
        } else if (mode === 'end_of_track') {
            setSleepTimerRemaining(Math.max(1, duration - currentTime))
        } else {
            const minutes = parseInt(mode, 10)
            setSleepTimerRemaining(minutes * 60)
        }
        setShowSleepTimerModal(false)
    }

    const copyRoomLink = () => {
        const url = `${window.location.origin}/app?room=${roomCode}`
        navigator.clipboard?.writeText(url)
        setCopiedRoomLink(true)
        setTimeout(() => setCopiedRoomLink(false), 2000)
    }

    // Reaction trigger
    const sendReaction = (emoji: string) => {
        void sendRoomReaction(emoji)
    }

    const handleSendChat = (e: React.FormEvent) => {
        e.preventDefault()
        if (!newChatText.trim()) return
        void sendChat(newChatText.trim())
        setNewChatText('')
    }

    // Auto-scroll active lyric line into view
    useEffect(() => {
        if (!showLyrics || lyrics.length === 0) return
        const activeIdx = lyrics.findIndex(
            (line, idx) =>
                currentTime >= line.time &&
                (idx === lyrics.length - 1 || currentTime < lyrics[idx + 1].time)
        )
        if (activeIdx !== -1 && lyricsContainerRef.current) {
            const activeEl = lyricsContainerRef.current.children[activeIdx] as HTMLElement
            if (activeEl) {
                activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
        }
    }, [currentTime, showLyrics, lyrics])

    return (
        <div className="min-h-screen bg-[#0a0a0c] text-white flex flex-col font-sans selection:bg-red-500 selection:text-white">
            {/* Top Navigation Bar */}
            <header className="h-16 border-b border-white/10 bg-[#0f0f13]/90 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-50">
                <div className="flex items-center gap-4">
                    <Link
                        to="/"
                        className="flex items-center gap-2 group hover:opacity-80 transition-opacity"
                        title="Back to OpenTube Homepage"
                    >
                        <ArrowLeft className="w-5 h-5 text-zinc-400 group-hover:text-white" />
                        <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shadow-lg shadow-red-600/30">
                            <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="font-bold text-lg tracking-tight">OpenTube</span>
                            <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30">
                                Web Client
                            </span>
                        </div>
                    </Link>
                </div>

                {/* Center Search Bar */}
                <div className="flex-1 max-w-xl mx-4">
                    <div className="relative">
                        {isLoadingFeed ? (
                            <Loader2 className="w-4 h-4 text-red-500 animate-spin absolute left-3.5 top-1/2 -translate-y-1/2" />
                        ) : (
                            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        )}
                        <input
                            type="text"
                            placeholder="Search YouTube videos, songs, artists, or paste YouTube link..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && searchQuery.trim()) {
                                    setIsLoadingFeed(true)
                                    searchYouTube(searchQuery, activeTab === 'music' ? 'music' : 'video')
                                        .then(setFeedItems)
                                        .finally(() => setIsLoadingFeed(false))
                                }
                            }}
                            className="w-full bg-zinc-900/90 border border-white/10 rounded-full pl-10 pr-4 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
                        />
                    </div>
                </div>

                {/* Right Quick Controls */}
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setShowConnectModal(true)}
                        className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
                        title="Connect to Android TV or Mobile"
                    >
                        <Tv className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Connect TV</span>
                    </button>

                    {/* Active Track Indicator */}
                    <div className="hidden lg:flex items-center gap-2 bg-zinc-900/90 border border-white/10 px-3 py-1 rounded-full text-xs">
                        <Disc3 className={`w-3.5 h-3.5 text-red-500 ${isPlaying ? 'animate-spin' : ''}`} />
                        <span className="max-w-[120px] truncate font-medium text-zinc-300">
                            {currentTrack.title}
                        </span>
                        {isPlaying && (
                            <div className="flex items-end gap-0.5 h-3">
                                <span className="w-0.5 h-full bg-red-500 animate-pulse" />
                                <span className="w-0.5 h-2/3 bg-red-500 animate-pulse delay-75" />
                                <span className="w-0.5 h-4/5 bg-red-500 animate-pulse delay-150" />
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Application Shell */}
            <div className="flex-1 flex overflow-hidden relative">
                {/* Left Navigation Sidebar */}
                <aside className="w-16 md:w-56 border-r border-white/10 bg-[#0d0d11] flex flex-col justify-between py-4 shrink-0">
                    <nav className="space-y-1.5 px-2">
                        <button
                            onClick={() => {
                                setActiveTab('home')
                                setSearchQuery('')
                            }}
                            className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors ${
                                activeTab === 'home'
                                    ? 'bg-red-500/15 text-red-400 font-semibold'
                                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                            }`}
                        >
                            <Compass className="w-5 h-5 shrink-0" />
                            <span className="hidden md:inline">Explore Feed</span>
                        </button>

                        <button
                            onClick={() => {
                                setActiveTab('music')
                                setSearchQuery('')
                            }}
                            className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors ${
                                activeTab === 'music'
                                    ? 'bg-red-500/15 text-red-400 font-semibold'
                                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                            }`}
                        >
                            <Music className="w-5 h-5 shrink-0" />
                            <span className="hidden md:inline">YouTube Music</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('share-together')}
                            className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors ${
                                activeTab === 'share-together'
                                    ? 'bg-red-500/15 text-red-400 font-semibold'
                                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                            }`}
                        >
                            <Users className="w-5 h-5 shrink-0" />
                            <span className="hidden md:inline">Share Together</span>
                            {isInRoom && (
                                <span className="hidden md:inline-block ml-auto text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded-full font-bold">
                                    LIVE
                                </span>
                            )}
                        </button>

                        <button
                            onClick={() => setActiveTab('library')}
                            className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors ${
                                activeTab === 'library'
                                    ? 'bg-red-500/15 text-red-400 font-semibold'
                                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                            }`}
                        >
                            <Bookmark className="w-5 h-5 shrink-0" />
                            <span className="hidden md:inline">Library & History</span>
                            {favorites.length > 0 && (
                                <span className="hidden md:inline-block ml-auto text-xs text-zinc-500">
                                    {favorites.length}
                                </span>
                            )}
                        </button>
                    </nav>

                    {/* Bottom Sidebar Info */}
                    <div className="px-3 text-xs text-zinc-500 hidden md:block">
                        <div className="p-3 bg-white/5 rounded-xl border border-white/5 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-zinc-300 font-medium">
                                <Sparkles className="w-3.5 h-3.5 text-red-400" />
                                <span>Zero-Data Mode</span>
                            </div>
                            <p className="text-[11px] leading-relaxed text-zinc-400">
                                Favorites, history, and room states remain fully private in your browser.
                            </p>
                        </div>
                    </div>
                </aside>

                {/* Central Content Area */}
                <main className="flex-1 overflow-y-auto bg-[#0a0a0c] p-4 md:p-6 pb-32">
                    {/* Active Playback Error Warning Banner */}
                    {playbackError && (
                        <div className="max-w-7xl mx-auto mb-4 bg-amber-500/15 border border-amber-500/30 rounded-xl p-3.5 flex items-center justify-between text-xs text-amber-200">
                            <div className="flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                                <span>{playbackError}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <a
                                    href={`https://www.youtube.com/watch?v=${currentTrack.id}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 rounded text-amber-300 font-semibold flex items-center gap-1 transition-colors"
                                >
                                    <span>Watch on YouTube</span>
                                    <ExternalLink className="w-3 h-3" />
                                </a>
                                <button
                                    onClick={() => handlePlayNext()}
                                    className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 rounded text-white font-semibold transition-colors"
                                >
                                    Play Next
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Theater Video Stage Spacer (When Theater is Expanded) */}
                    {showTheater && !isFullscreen && (
                        <div className="max-w-5xl mx-auto mb-6 aspect-video max-h-[540px] pointer-events-none" />
                    )}

                    {/* Home / Music Hub View */}
                    {(activeTab === 'home' || activeTab === 'music') && (
                        <div className="space-y-6 max-w-7xl mx-auto">
                            {/* Filter Chips Bar */}
                            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                                {['All', 'Music', 'Lo-Fi', 'Pop', 'Synthwave', 'Rock', 'Hip Hop', 'Gaming'].map(
                                    (cat) => (
                                        <button
                                            key={cat}
                                            onClick={() => handleCategorySelect(cat)}
                                            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                                                activeCategory === cat
                                                    ? 'bg-white text-black'
                                                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-white/5'
                                            }`}
                                        >
                                            {cat}
                                        </button>
                                    )
                                )}
                            </div>

                            {/* Feed Header */}
                            <div>
                                <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center justify-between">
                                    <span>
                                        {searchQuery.trim()
                                            ? `Search Results for "${searchQuery}"`
                                            : activeTab === 'music'
                                            ? 'Trending YouTube Music & Top Hits'
                                            : 'Explore Recommended Videos'}
                                    </span>
                                    <span className="text-xs text-zinc-500 font-normal">
                                        Showing {feedItems.length} items
                                    </span>
                                </h2>

                                {isLoadingFeed ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
                                        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                                            <div
                                                key={i}
                                                className="rounded-xl overflow-hidden bg-zinc-900/40 border border-white/5 animate-pulse"
                                            >
                                                <div className="aspect-video bg-zinc-800" />
                                                <div className="p-3.5 space-y-2">
                                                    <div className="h-4 bg-zinc-800 rounded w-3/4" />
                                                    <div className="h-3 bg-zinc-800 rounded w-1/2" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
                                        {feedItems.map((item) => {
                                            const isCurrent = currentTrack.id === item.id
                                            const isFav = favorites.includes(item.id)

                                            return (
                                                <div
                                                    key={item.id}
                                                    className={`group rounded-xl overflow-hidden border transition-all duration-200 cursor-pointer ${
                                                        isCurrent
                                                            ? 'bg-red-500/10 border-red-500/40 shadow-lg shadow-red-500/10'
                                                            : 'bg-zinc-900/60 border-white/5 hover:border-white/20 hover:bg-zinc-900'
                                                    }`}
                                                    onClick={() => handlePlayTrack(item)}
                                                >
                                                    {/* Thumbnail Container */}
                                                    <div className="relative aspect-video bg-zinc-800 overflow-hidden">
                                                        <img
                                                            src={item.thumbnail}
                                                            alt={item.title}
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                            loading="lazy"
                                                        />
                                                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                            <div className="w-12 h-12 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                                                                <Play className="w-6 h-6 fill-white ml-0.5" />
                                                            </div>
                                                        </div>

                                                        {/* Duration Badge */}
                                                        <span className={`absolute bottom-2 right-2 px-1.5 py-0.5 text-[11px] font-semibold rounded ${
                                                            item.duration === 'LIVE' ? 'bg-red-600 text-white animate-pulse' : 'bg-black/80 text-zinc-200'
                                                        }`}>
                                                            {item.duration}
                                                        </span>

                                                        {/* Category / Genre Badge */}
                                                        {item.badge && (
                                                            <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-red-600/90 rounded text-white shadow">
                                                                {item.badge}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Content Details */}
                                                    <div className="p-3.5 flex flex-col justify-between">
                                                        <h3 className="font-semibold text-sm line-clamp-2 text-zinc-100 group-hover:text-white leading-snug">
                                                            {item.title}
                                                        </h3>
                                                        <div className="mt-2 flex items-center justify-between text-xs text-zinc-400">
                                                            <div className="min-w-0 pr-2">
                                                                <p className="font-medium text-zinc-300 hover:underline truncate">
                                                                    {item.channel}
                                                                </p>
                                                                <p className="text-[11px] text-zinc-500 mt-0.5">
                                                                    {item.views} • {item.published}
                                                                </p>
                                                            </div>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    toggleFavorite(item.id)
                                                                }}
                                                                className={`p-1.5 rounded-full hover:bg-white/10 transition-colors shrink-0 ${
                                                                    isFav
                                                                        ? 'text-red-500'
                                                                        : 'text-zinc-500 hover:text-white'
                                                                }`}
                                                                title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                                                            >
                                                                <Heart
                                                                    className={`w-4 h-4 ${
                                                                        isFav ? 'fill-red-500' : ''
                                                                    }`}
                                                                />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Share Together Room View */}
                    {activeTab === 'share-together' && (
                        <div className="max-w-4xl mx-auto space-y-6">
                            <div className="bg-zinc-900 border border-red-500/20 rounded-2xl p-6">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <Users className="w-6 h-6 text-red-400" />
                                            <h2 className="text-xl font-bold">Share Together (Web Client)</h2>
                                        </div>
                                        <p className="text-sm text-zinc-400 mt-1">
                                            Join the encrypted room over public Nostr relays to share live chat and reactions.
                                        </p>
                                    </div>

                                    {!isInRoom ? (
                                        <div className="flex flex-wrap items-center gap-2">
                                            <input
                                                type="text"
                                                placeholder="Nickname"
                                                value={roomNickname}
                                                onChange={(e) => setRoomNickname(e.target.value)}
                                                className="w-28 bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                                            />
                                            <input
                                                type="text"
                                                placeholder="Room code (e.g. OT-ABCD-EFGH)"
                                                value={inputRoomCode}
                                                onChange={(e) => setInputRoomCode(e.target.value.toUpperCase())}
                                                className="bg-black/60 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                                            />
                                            <Button
                                                onClick={() => {
                                                    if (inputRoomCode.trim()) {
                                                        void joinRoom(inputRoomCode.trim(), roomNickname)
                                                    }
                                                }}
                                                variant="primary"
                                                size="sm"
                                            >
                                                Join Room
                                            </Button>
                                            <Button
                                                onClick={() => {
                                                    void createRoom(roomNickname)
                                                }}
                                                variant="secondary"
                                                size="sm"
                                            >
                                                Create
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <div className="bg-black/40 border border-white/10 px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold text-red-400">
                                                ROOM: {roomCode}
                                            </div>
                                            <Button
                                                onClick={() => void leaveRoom()}
                                                variant="ghost"
                                                size="sm"
                                                className="text-red-400 hover:bg-red-500/10"
                                            >
                                                Leave
                                            </Button>
                                        </div>
                                    )}
                                    {room.error && <p className="mt-2 text-sm text-red-300">{room.error}</p>}
                                    {isInRoom && <p className="mt-2 text-xs text-zinc-400">{room.connecting ? 'Connecting to room relays…' : `Connected relays: ${room.connectedRelays}`}</p>}
                                </div>
                            </div>

                            {isInRoom ? (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {/* Left: Active Stream Card & Floating Reactions */}
                                    <div className="md:col-span-2 space-y-4">
                                        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 relative overflow-hidden">
                                            <div className="flex items-center gap-4">
                                                <img
                                                    src={currentTrack.thumbnail}
                                                    alt={currentTrack.title}
                                                    className="w-24 h-16 object-cover rounded-xl shadow-md shrink-0"
                                                />
                                                <div className="min-w-0">
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full border border-red-500/20">
                                                        Now playing
                                                    </span>
                                                    <h3 className="font-bold text-base text-white truncate mt-1">
                                                        {currentTrack.title}
                                                    </h3>
                                                    <p className="text-xs text-zinc-400 truncate">{currentTrack.channel}</p>
                                                </div>
                                            </div>

                                            {/* Reaction Trigger Bar */}
                                            <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
                                                <span className="text-xs text-zinc-400">Broadcast Emoji:</span>
                                                <div className="flex items-center gap-2">
                                                    {['🔥', '❤️', '👏', '🎉', '⚡', '🎧'].map((emoji) => (
                                                        <button
                                                            key={emoji}
                                                            onClick={() => sendReaction(emoji)}
                                                            className="text-lg hover:scale-125 transition-transform p-1.5 rounded-lg hover:bg-white/5 active:scale-95"
                                                        >
                                                            {emoji}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Room Participants */}
                                        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5">
                                            <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-wider mb-3">
                                                Room Members ({room.members.length} Active)
                                            </h3>
                                            <div className="flex items-center gap-3">
                                                {room.members.map((member) => (
                                                    <div key={member.id} className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs ${member.id === room.memberId ? 'bg-red-500/20 border-red-500/30 text-red-300 font-bold' : 'bg-black/40 border-white/5'}`}>
                                                        <span className={`w-2 h-2 rounded-full ${member.isHost ? 'bg-red-500' : 'bg-emerald-500'}`} />
                                                        <span>{member.name}{member.id === room.memberId ? ' (You)' : member.isHost ? ' (Host)' : ''}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-4">
                                            <div>
                                                <p className="text-xs uppercase tracking-wider text-zinc-400">Room Control</p>
                                                <p className="font-bold text-white">{room.mode === 'HOST_DJ' ? 'Host DJ Mode' : 'Party Mode'}</p>
                                            </div>
                                            {room.isHost && (
                                                <Button onClick={() => void setControlMode(room.mode === 'HOST_DJ' ? 'PARTY' : 'HOST_DJ')} variant="secondary" size="sm">
                                                    Switch to {room.mode === 'HOST_DJ' ? 'Party Mode' : 'Host DJ Mode'}
                                                </Button>
                                            )}
                                        </div>
                                        <p className="text-xs text-zinc-400">Voice calling is not available in browser rooms yet.</p>
                                    </div>

                                    {/* Right: Live Room Chat */}
                                    <div className="bg-zinc-900 border border-white/10 rounded-2xl p-4 flex flex-col h-[400px]">
                                        <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-wider mb-3 pb-2 border-b border-white/10">
                                            In-Room Chat
                                        </h3>

                                        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                                            {chatMessages.map((msg) => (
                                                <div
                                                    key={msg.id}
                                                    className={`p-2.5 rounded-xl text-xs ${
                                                        msg.isSelf
                                                            ? 'bg-red-500/20 border border-red-500/30 ml-4'
                                                            : 'bg-black/40 border border-white/5 mr-4'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between text-zinc-400 mb-1">
                                                        <span className="font-semibold text-zinc-200">{msg.sender}</span>
                                                        <span className="text-[10px]">{msg.timestamp}</span>
                                                    </div>
                                                    <p className="text-zinc-100">{msg.text}</p>
                                                </div>
                                            ))}
                                        </div>

                                        <form onSubmit={handleSendChat} className="mt-3 flex items-center gap-2">
                                            <input
                                                type="text"
                                                placeholder="Say something to the room..."
                                                value={newChatText}
                                                onChange={(e) => setNewChatText(e.target.value)}
                                                className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                                            />
                                            <button
                                                type="submit"
                                                className="p-2 bg-red-600 rounded-xl text-white hover:bg-red-500 transition-colors"
                                            >
                                                <Send className="w-4 h-4" />
                                            </button>
                                        </form>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-16 bg-zinc-900/40 rounded-2xl border border-white/5 space-y-3">
                                    <Users className="w-12 h-12 text-zinc-600 mx-auto" />
                                    <h3 className="text-lg font-bold">You are not in a room yet</h3>
                                    <p className="text-xs text-zinc-400 max-w-md mx-auto">
                                        Enter an active room code shared by your friend from their OpenTube Android phone, desktop app, or click Create to start your own party!
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Library View */}
                    {activeTab === 'library' && (
                        <div className="max-w-5xl mx-auto space-y-8">
                            {/* Favorites Section */}
                            <div>
                                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                                    <Heart className="w-5 h-5 text-red-500 fill-red-500" />
                                    <span>Starred Favorites ({favorites.length})</span>
                                </h2>

                                {favorites.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                        {feedItems
                                            .filter((item) => favorites.includes(item.id))
                                            .map((item) => (
                                                <div
                                                    key={item.id}
                                                    onClick={() => handlePlayTrack(item)}
                                                    className="flex items-center gap-3 p-3 bg-zinc-900/60 border border-white/5 rounded-xl hover:bg-zinc-900 cursor-pointer transition-colors"
                                                >
                                                    <img
                                                        src={item.thumbnail}
                                                        alt={item.title}
                                                        className="w-14 h-10 object-cover rounded-lg shrink-0"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-xs truncate text-zinc-200">
                                                            {item.title}
                                                        </p>
                                                        <p className="text-[11px] text-zinc-500">{item.channel}</p>
                                                    </div>
                                                </div>
                                            ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-zinc-500">Your starred favorites will appear here.</p>
                                )}
                            </div>

                            {/* History Section */}
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-lg font-bold flex items-center gap-2">
                                        <Sparkles className="w-5 h-5 text-zinc-400" />
                                        <span>Playback History ({history.length})</span>
                                    </h2>
                                    {history.length > 0 && (
                                        <button
                                            onClick={() => {
                                                setHistory([])
                                                localStorage.removeItem('opentube_web_history')
                                            }}
                                            className="text-xs text-zinc-500 hover:text-red-400 flex items-center gap-1 transition-colors"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            <span>Clear</span>
                                        </button>
                                    )}
                                </div>

                                {history.length > 0 ? (
                                    <div className="space-y-2">
                                        {history.map((item) => (
                                            <div
                                                key={item.id}
                                                onClick={() => handlePlayTrack(item)}
                                                className="flex items-center justify-between p-3 bg-zinc-900/40 hover:bg-zinc-900 border border-white/5 rounded-xl cursor-pointer transition-colors"
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <img
                                                        src={item.thumbnail}
                                                        alt={item.title}
                                                        className="w-14 h-10 object-cover rounded-lg shrink-0"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-xs truncate text-zinc-200">
                                                            {item.title}
                                                        </p>
                                                        <p className="text-[11px] text-zinc-500">{item.channel}</p>
                                                    </div>
                                                </div>
                                                <span className="text-xs text-zinc-500 font-mono shrink-0 ml-4">
                                                    {item.duration}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-zinc-500">
                                        Your local watch history will populate as you play songs and videos.
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </main>

                {/* Unified Persistent Video Player Stage (PiP, Expanded Theater, and Fullscreen) */}
                <aside
                    ref={videoContainerRef}
                    aria-label="Video Player Stage"
                    className={`transition-all duration-300 group ${
                        isFullscreen
                            ? 'fixed inset-0 z-50 w-screen h-screen bg-black flex items-center justify-center p-0 m-0'
                            : showTheater
                                ? 'fixed top-20 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,1100px)] aspect-video rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-black'
                                : 'fixed bottom-28 right-4 md:right-8 z-40 w-72 sm:w-80 aspect-video rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-black'
                    }`}
                >
                    {/* Overlay Controls */}
                    <div className="absolute top-2 right-2 z-20 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                        {showTheater && !isFullscreen && (
                            <button
                                onClick={() => setShowTheater(false)}
                                className="p-1 text-zinc-300 hover:text-white transition-colors"
                                title="Dock to PiP (T)"
                            >
                                <Minimize2 className="w-3.5 h-3.5" />
                            </button>
                        )}
                        {!showTheater && !isFullscreen && (
                            <button
                                onClick={() => setShowTheater(true)}
                                className="p-1 text-zinc-300 hover:text-white transition-colors"
                                title="Expand to Theater (T)"
                            >
                                <Maximize2 className="w-3.5 h-3.5" />
                            </button>
                        )}
                        <button
                            onClick={handleToggleFullscreen}
                            className="p-1 text-zinc-300 hover:text-white transition-colors"
                            title={isFullscreen ? 'Exit Fullscreen (F)' : 'Fullscreen (F)'}
                        >
                            {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
                        </button>
                        <a
                            href={`https://www.youtube.com/watch?v=${currentTrack.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 text-zinc-300 hover:text-white transition-colors"
                            title="Open in YouTube"
                        >
                            <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>
                    <div id="opentube-yt-iframe" className="w-full h-full" />
                </aside>
            </div>

            {/* Synced Lyrics Slide-over Drawer */}
            <AnimatePresence>
                {showLyrics && (
                    <motion.div
                        initial={{ opacity: 0, x: 300 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 300 }}
                        className="fixed right-0 top-16 bottom-24 w-80 md:w-96 bg-[#0f0f14]/95 backdrop-blur-xl border-l border-white/10 p-6 z-40 flex flex-col shadow-2xl"
                    >
                        <div className="flex items-center justify-between pb-4 border-b border-white/10">
                            <div className="flex items-center gap-2">
                                <Music className="w-4 h-4 text-red-500" />
                                <h3 className="font-bold text-sm uppercase tracking-wider">Synced Lyrics</h3>
                            </div>
                            <button
                                onClick={() => setShowLyrics(false)}
                                className="text-xs text-zinc-400 hover:text-white"
                            >
                                Close
                            </button>
                        </div>

                        <div ref={lyricsContainerRef} className="flex-1 overflow-y-auto space-y-5 py-6">
                            {isLoadingLyrics ? (
                                <div className="flex flex-col items-center justify-center py-20 text-zinc-500 text-xs space-y-3">
                                    <Loader2 className="w-6 h-6 animate-spin text-red-500" />
                                    <p>Fetching synchronized lyrics from LRCLIB...</p>
                                </div>
                            ) : lyrics.length > 0 ? (
                                lyrics.map((line, idx) => {
                                    const isActive =
                                        currentTime >= line.time &&
                                        (idx === lyrics.length - 1 || currentTime < lyrics[idx + 1].time)

                                    return (
                                        <p
                                            key={idx}
                                            onClick={() => {
                                                setCurrentTime(line.time)
                                                bridgeRef.current?.seekTo(line.time, true)
                                            }}
                                            className={`text-base font-semibold transition-all duration-300 cursor-pointer ${
                                                isActive
                                                    ? 'text-red-400 scale-105 transform translate-x-1 font-bold'
                                                    : 'text-zinc-500 hover:text-zinc-300'
                                            }`}
                                        >
                                            {line.text}
                                        </p>
                                    )
                                })
                            ) : (
                                <div className="text-center py-20 text-zinc-500 text-xs space-y-2">
                                    <p>No timed lyrics available for this track.</p>
                                    <p className="text-[11px] text-zinc-600">
                                        Lyrics auto-sync for popular YouTube Music tracks via LRCLIB.
                                    </p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Up Next Queue Slide-over Drawer */}
            <AnimatePresence>
                {showQueue && (
                    <motion.div
                        initial={{ opacity: 0, x: 300 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 300 }}
                        className="fixed right-0 top-16 bottom-24 w-80 md:w-96 bg-[#0f0f14]/95 backdrop-blur-xl border-l border-white/10 p-6 z-40 flex flex-col shadow-2xl"
                    >
                        <div className="flex items-center justify-between pb-4 border-b border-white/10">
                            <div className="flex items-center gap-2">
                                <ListMusic className="w-4 h-4 text-red-500" />
                                <h3 className="font-bold text-sm uppercase tracking-wider">Up Next ({queue.length})</h3>
                            </div>
                            <div className="flex items-center gap-3">
                                {queue.length > 0 && (
                                    <button
                                        onClick={() => setQueue([])}
                                        className="text-xs text-zinc-500 hover:text-red-400"
                                    >
                                        Clear
                                    </button>
                                )}
                                <button
                                    onClick={() => setShowQueue(false)}
                                    className="text-xs text-zinc-400 hover:text-white"
                                >
                                    Close
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-3 py-4">
                            {queue.length > 0 ? (
                                queue.map((item, idx) => (
                                    <div
                                        key={item.id + idx}
                                        onClick={() => {
                                            const newQueue = queue.filter((_, qIdx) => qIdx !== idx)
                                            setQueue(newQueue)
                                            handlePlayTrack(item)
                                        }}
                                        className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-900/60 hover:bg-zinc-800 border border-white/5 cursor-pointer transition-colors"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <img
                                                src={item.thumbnail}
                                                alt={item.title}
                                                className="w-12 h-8 object-cover rounded-md shrink-0"
                                            />
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold truncate text-white">
                                                    {item.title}
                                                </p>
                                                <p className="text-[11px] text-zinc-400 truncate">{item.channel}</p>
                                            </div>
                                        </div>
                                        <span className="text-[11px] text-zinc-500 font-mono ml-2 shrink-0">
                                            {item.duration}
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-20 text-zinc-500 text-xs space-y-2">
                                    <p>Queue is empty.</p>
                                    <p className="text-[11px] text-zinc-600">
                                        OpenTube will automatically pick related tracks when the current song ends.
                                    </p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Floating Live Reaction Particle Layer */}
            <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
                {floatingReactions.map((reaction) => (
                    <motion.div
                        key={reaction.id}
                        initial={{ opacity: 1, y: '90vh', scale: 0.8 }}
                        animate={{ opacity: 0, y: '20vh', scale: 1.8 }}
                        transition={{ duration: 2.2, ease: 'easeOut' }}
                        style={{ left: `${reaction.x}%` }}
                        className="absolute text-4xl"
                    >
                        {reaction.emoji}
                    </motion.div>
                ))}
            </div>

            {/* Bottom Docked Global Player Bar */}
            <footer className="fixed bottom-0 left-0 right-0 h-24 bg-[#0d0d12]/95 backdrop-blur-xl border-t border-white/10 px-4 md:px-6 flex items-center justify-between z-50">
                {/* Left: Track Information */}
                <div className="flex items-center gap-3.5 w-1/4 min-w-0">
                    <div
                        className="relative group shrink-0 cursor-pointer"
                        onClick={() => setShowTheater(!showTheater)}
                    >
                        <img
                            src={currentTrack.thumbnail}
                            alt={currentTrack.title}
                            className="w-12 h-12 md:w-14 md:h-14 rounded-xl object-cover shadow-md group-hover:opacity-80 transition-opacity"
                        />
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 rounded-xl">
                            {showTheater ? (
                                <Minimize2 className="w-5 h-5 text-white" />
                            ) : (
                                <Maximize2 className="w-5 h-5 text-white" />
                            )}
                        </div>
                    </div>
                    <div className="min-w-0">
                        <p className="font-semibold text-sm truncate text-white">{currentTrack.title}</p>
                        <p className="text-xs text-zinc-400 truncate mt-0.5">{currentTrack.channel}</p>
                    </div>
                    <button
                        onClick={() => toggleFavorite(currentTrack.id)}
                        className={`hidden sm:block p-1.5 rounded-full hover:bg-white/10 transition-colors ${
                            favorites.includes(currentTrack.id)
                                ? 'text-red-500'
                                : 'text-zinc-500 hover:text-white'
                        }`}
                    >
                        <Heart className={`w-4 h-4 ${favorites.includes(currentTrack.id) ? 'fill-red-500' : ''}`} />
                    </button>
                </div>

                {/* Center: Controls & Scrubber */}
                <div className="flex flex-col items-center gap-1.5 w-2/4 max-w-xl">
                    <div className="flex items-center gap-4">
                        {/* Shuffle button */}
                        <button
                            onClick={() => setIsShuffle(!isShuffle)}
                            className={`p-1.5 rounded-lg text-xs transition-colors ${
                                isShuffle ? 'text-red-500' : 'text-zinc-500 hover:text-white'
                            }`}
                            title="Shuffle Feed"
                        >
                            <Shuffle className="w-4 h-4" />
                        </button>

                        {/* Skip Back */}
                        <button
                            onClick={handlePlayPrev}
                            className="text-zinc-400 hover:text-white transition-colors"
                            title="Previous / Restart Track"
                        >
                            <SkipBack className="w-4 h-4" />
                        </button>

                        {/* Play / Pause Toggle */}
                        <button
                            onClick={handleTogglePlay}
                            className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
                        >
                            {isPlaying ? (
                                <Pause className="w-5 h-5 fill-black" />
                            ) : (
                                <Play className="w-5 h-5 fill-black ml-0.5" />
                            )}
                        </button>

                        {/* Skip Forward */}
                        <button
                            onClick={handlePlayNext}
                            className="text-zinc-400 hover:text-white transition-colors"
                            title="Next Track"
                        >
                            <SkipForward className="w-4 h-4" />
                        </button>

                        {/* Repeat Mode */}
                        <button
                            onClick={() => {
                                const modes: RepeatMode[] = ['off', 'all', 'one']
                                const nextIdx = (modes.indexOf(repeatMode) + 1) % modes.length
                                setRepeatMode(modes[nextIdx])
                            }}
                            className={`p-1.5 rounded-lg text-xs transition-colors ${
                                repeatMode !== 'off' ? 'text-red-500' : 'text-zinc-500 hover:text-white'
                            }`}
                            title={`Repeat: ${repeatMode}`}
                        >
                            {repeatMode === 'one' ? (
                                <Repeat1 className="w-4 h-4" />
                            ) : (
                                <Repeat className="w-4 h-4" />
                            )}
                        </button>
                    </div>

                    {/* Scrubber Progress Bar */}
                    <div className="w-full flex items-center gap-3 text-[11px] font-mono text-zinc-400">
                        <span>{formatSeconds(currentTime)}</span>
                        <input
                            type="range"
                            min={0}
                            max={duration || 100}
                            value={currentTime}
                            onChange={(e) => handleScrubChange(Number(e.target.value))}
                            onMouseUp={(e) => handleScrubCommit(Number((e.target as HTMLInputElement).value))}
                            onTouchEnd={(e) => handleScrubCommit(Number((e.target as HTMLInputElement).value))}
                            className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-red-500"
                        />
                        <span>{formatSeconds(duration)}</span>
                        <button
                            onClick={handleCyclePlaybackRate}
                            className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] text-zinc-300"
                            title="Playback Speed"
                        >
                            {playbackRate}x
                        </button>
                    </div>
                </div>

                {/* Right: Audio Volume & Secondary Controls */}
                <div className="flex items-center justify-end gap-3 w-1/4">
                    {/* Up Next Queue */}
                    <button
                        onClick={() => setShowQueue(!showQueue)}
                        className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                            showQueue
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                        }`}
                        title="Toggle Queue"
                    >
                        <ListMusic className="w-4 h-4" />
                        {queue.length > 0 && (
                            <span className="hidden xl:inline text-[10px] bg-red-500/30 px-1 rounded font-bold">
                                {queue.length}
                            </span>
                        )}
                    </button>

                    {/* Synced Lyrics Toggle */}
                    <button
                        onClick={() => setShowLyrics(!showLyrics)}
                        className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                            showLyrics
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                        }`}
                        title="Toggle Synced Lyrics"
                    >
                        <Music className="w-4 h-4" />
                        <span className="hidden lg:inline">Lyrics</span>
                    </button>

                    {/* Sleep Timer */}
                    <button
                        onClick={() => setShowSleepTimerModal(true)}
                        className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors relative ${
                            sleepTimerRemaining !== null || sleepTimerMode !== 'off'
                                ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                        }`}
                        title="Sleep Timer"
                    >
                        <Moon className="w-4 h-4" />
                        {sleepTimerRemaining !== null && (
                            <span className="hidden xl:inline text-[10px] font-mono font-bold bg-indigo-500/30 px-1 rounded">
                                {formatSeconds(sleepTimerRemaining)}
                            </span>
                        )}
                    </button>

                    {/* Audio Enhancements */}
                    <button
                        onClick={() => setShowAudioSettingsModal(true)}
                        className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                            skipSilence || volumeNormalization
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                        }`}
                        title="Audio Settings"
                    >
                        <Sliders className="w-4 h-4" />
                    </button>

                    {/* Theater Video View Toggle */}
                    <button
                        onClick={() => setShowTheater(!showTheater)}
                        className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                            showTheater
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                        }`}
                        title={showTheater ? 'Dock to Mini Player (T)' : 'Expand to Theater (T)'}
                    >
                        <Maximize2 className="w-4 h-4" />
                    </button>

                    {/* Dedicated Fullscreen Toggle */}
                    <button
                        onClick={handleToggleFullscreen}
                        className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                            isFullscreen
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                        }`}
                        title={isFullscreen ? 'Exit Fullscreen (F)' : 'Enter Fullscreen (F)'}
                    >
                        {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                    </button>

                    {/* Dedicated Volume Controls & Responsive Slider */}
                    <div className="flex items-center gap-1 sm:gap-1.5 bg-white/5 px-2 py-1 rounded-xl border border-white/5">
                        <button
                            onClick={() => handleVolumeChange(Math.max(0, volume - 10))}
                            className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                            title="Volume Down -10% (Down Arrow)"
                        >
                            <Volume className="w-3.5 h-3.5" />
                        </button>
                        <button
                            onClick={handleToggleMute}
                            className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                            title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
                        >
                            {isMuted || volume === 0 ? (
                                <VolumeX className="w-4 h-4 text-red-400" />
                            ) : volume < 50 ? (
                                <Volume1 className="w-4 h-4 text-zinc-300" />
                            ) : (
                                <Volume2 className="w-4 h-4 text-zinc-300" />
                            )}
                        </button>
                        <button
                            onClick={() => handleVolumeChange(Math.min(100, volume + 10))}
                            className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                            title="Volume Up +10% (Up Arrow)"
                        >
                            <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <input
                            type="range"
                            min={0}
                            max={100}
                            value={isMuted ? 0 : volume}
                            onChange={(e) => handleVolumeChange(Number(e.target.value))}
                            className="w-14 sm:w-20 h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-red-500"
                            title={`Volume: ${isMuted ? 0 : volume}%`}
                        />
                        <span className="text-[10px] font-mono text-zinc-400 w-6 text-right select-none hidden sm:inline">
                            {isMuted ? '0%' : `${volume}%`}
                        </span>
                    </div>
                </div>
            </footer>

            {/* Sleep Timer Modal */}
            <AnimatePresence>
                {showSleepTimerModal && (
                    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className="bg-[#121218] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl"
                        >
                            <div className="flex items-center justify-between p-4 border-b border-white/10">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-400">
                                        <Moon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-white text-base">Sleep Timer</h3>
                                        <p className="text-xs text-zinc-400">Peaceful sleep with volume fade-out</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowSleepTimerModal(false)}
                                    className="p-1.5 rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Active Countdown Banner */}
                            {sleepTimerRemaining !== null && (
                                <div className="p-3 bg-indigo-500/10 border-b border-indigo-500/20 flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-indigo-300 text-xs">
                                        <Clock className="w-4 h-4 animate-spin text-indigo-400" />
                                        <span>Stops in: <strong>{formatSeconds(sleepTimerRemaining)}</strong></span>
                                    </div>
                                    <button
                                        onClick={() => setSleepTimerRemaining((r) => (r ? r + 900 : 900))}
                                        className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold px-2 py-0.5 rounded bg-indigo-500/20"
                                    >
                                        +15 min
                                    </button>
                                </div>
                            )}

                            {/* Timer Options */}
                            <div className="p-3 space-y-1.5">
                                {[
                                    { label: '15 Minutes', mode: '15' as const },
                                    { label: '30 Minutes', mode: '30' as const },
                                    { label: '45 Minutes', mode: '45' as const },
                                    { label: '60 Minutes', mode: '60' as const },
                                    { label: 'End of Current Track', mode: 'end_of_track' as const },
                                ].map((opt) => (
                                    <button
                                        key={opt.mode}
                                        onClick={() => setSleepTimer(opt.mode)}
                                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                                            sleepTimerMode === opt.mode
                                                ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                                                : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                                        }`}
                                    >
                                        <span>{opt.label}</span>
                                        {sleepTimerMode === opt.mode && <Check className="w-4 h-4 text-white" />}
                                    </button>
                                ))}

                                {sleepTimerMode !== 'off' && (
                                    <button
                                        onClick={() => setSleepTimer('off')}
                                        className="w-full text-center py-2 text-xs text-red-400 hover:text-red-300 font-medium transition-colors"
                                    >
                                        Turn Off Sleep Timer
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Audio Enhancements Modal */}
            <AnimatePresence>
                {showAudioSettingsModal && (
                    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className="bg-[#121218] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl"
                        >
                            <div className="flex items-center justify-between p-4 border-b border-white/10">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
                                        <Sliders className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-white text-base">Audio & Acoustics</h3>
                                        <p className="text-xs text-zinc-400">OpenTube Sound Enhancement</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowAudioSettingsModal(false)}
                                    className="p-1.5 rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="p-4 space-y-4 text-sm">
                                {/* Silence Trimming Toggle */}
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="font-semibold text-white">Smart Silence Trimming</p>
                                        <p className="text-xs text-zinc-400 mt-0.5">
                                            Detects and skips quiet intros, outros, and podcast pauses.
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setSkipSilence(!skipSilence)}
                                        className={`w-11 h-6 rounded-full transition-colors relative flex items-center px-0.5 ${
                                            skipSilence ? 'bg-emerald-500' : 'bg-zinc-700'
                                        }`}
                                    >
                                        <div
                                            className={`w-5 h-5 rounded-full bg-white transition-transform ${
                                                skipSilence ? 'translate-x-5' : 'translate-x-0'
                                            }`}
                                        />
                                    </button>
                                </div>

                                <div className="h-px bg-white/5" />

                                {/* Volume Normalization Toggle */}
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="font-semibold text-white">EBU R128 Normalization</p>
                                        <p className="text-xs text-zinc-400 mt-0.5">
                                            Matches loudness to -14 LUFS so tracks and videos play at uniform volume.
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setVolumeNormalization(!volumeNormalization)}
                                        className={`w-11 h-6 rounded-full transition-colors relative flex items-center px-0.5 ${
                                            volumeNormalization ? 'bg-emerald-500' : 'bg-zinc-700'
                                        }`}
                                    >
                                        <div
                                            className={`w-5 h-5 rounded-full bg-white transition-transform ${
                                                volumeNormalization ? 'translate-x-5' : 'translate-x-0'
                                            }`}
                                        />
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Connect Device / TV & Share QR Modal */}
            <AnimatePresence>
                {showConnectModal && (
                    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className="bg-[#121218] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
                        >
                            <div className="flex items-center justify-between p-4 border-b border-white/10">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2 rounded-xl bg-red-500/15 text-red-400">
                                        <Tv className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-white text-base">Connect TV or Mobile</h3>
                                        <p className="text-xs text-zinc-400">Synchronize queue, player & live rooms</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowConnectModal(false)}
                                    className="p-1.5 rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="p-5 flex flex-col items-center text-center">
                                {/* Interactive QR Visualizer */}
                                <div className="p-3 bg-white rounded-2xl shadow-xl flex items-center justify-center relative mb-4">
                                    <div className="w-36 h-36 bg-zinc-950 rounded-xl p-2 flex flex-col justify-between">
                                        <div className="flex justify-between">
                                            <div className="w-8 h-8 bg-red-500 rounded border-2 border-white flex items-center justify-center">
                                                <div className="w-3 h-3 bg-white rounded-sm" />
                                            </div>
                                            <div className="w-8 h-8 bg-red-500 rounded border-2 border-white flex items-center justify-center">
                                                <div className="w-3 h-3 bg-white rounded-sm" />
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-center">
                                            <QrCode className="w-10 h-10 text-white opacity-85" />
                                        </div>
                                        <div className="flex justify-between items-end">
                                            <div className="w-8 h-8 bg-red-500 rounded border-2 border-white flex items-center justify-center">
                                                <div className="w-3 h-3 bg-white rounded-sm" />
                                            </div>
                                            <div className="text-[9px] font-mono font-bold text-red-400">OPENTUBE</div>
                                        </div>
                                    </div>
                                </div>

                                <p className="text-xs text-zinc-400 max-w-xs mb-3">
                                    Scan with OpenTube on your phone or Android TV, or share your room code to listen together in sync.
                                </p>

                                {/* Room Code & Copy */}
                                <div className="w-full bg-zinc-900 border border-white/10 rounded-xl p-2.5 flex items-center justify-between mb-4">
                                    <div className="text-left pl-1">
                                        <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Live Room Code</p>
                                        <p className="font-mono font-bold text-white text-sm tracking-widest">{roomCode}</p>
                                    </div>
                                    <button
                                        onClick={copyRoomLink}
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-semibold transition-colors"
                                    >
                                        {copiedRoomLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                        <span>{copiedRoomLink ? 'Copied' : 'Copy Link'}</span>
                                    </button>
                                </div>

                                <div className="w-full text-left space-y-1.5 text-xs text-zinc-400 bg-white/5 p-3 rounded-xl border border-white/5">
                                    <p className="text-white font-medium">How to pair:</p>
                                    <p>1. Open OpenTube on Android TV or Mobile.</p>
                                    <p>2. Go to <strong>Share Together</strong> or <strong>Play on</strong>.</p>
                                    <p>3. Join room <strong>{roomCode}</strong> to sync tracks, queue and reactions.</p>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    )
}

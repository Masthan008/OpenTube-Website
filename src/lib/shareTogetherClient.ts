const RELAYS = [
    'wss://relay.damus.io',
    'wss://relay.primal.net',
    'wss://nos.lol',
    'wss://relay.snort.social',
    'wss://nostr.mom',
    'wss://relay.nostr.net',
    'wss://nostr-pub.wellorder.net',
    'wss://offchain.pub',
]
const ROOM_KIND = 21420
const ROOM_SALT = new TextEncoder().encode('opentube/together/key')
const ROOM_TAG_PREFIX = 'opentube/together/tag/'
const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

export interface ShareTogetherMember {
    id: string
    name: string
    avatarId: number
    isHost: boolean
    isMuted: boolean
    isSpeaking: boolean
    joinedAt: number
}

export interface ShareTogetherChatMessage {
    id: string
    senderId: string
    senderName: string
    senderAvatarId: number
    text: string
    isSystem: boolean
    timestamp: number
}

export interface ShareTogetherRoomState {
    roomCode: string | null
    memberId: string | null
    hostId: string | null
    isHost: boolean
    members: ShareTogetherMember[]
    messages: ShareTogetherChatMessage[]
    mode: 'HOST_DJ' | 'PARTY'
    connectedRelays: number
    connecting: boolean
    error: string | null
    remoteMedia: SyncMediaState | null
    remoteMediaSenderId: string | null
}

export interface SyncMediaState {
    mediaId: string
    title: string
    subtitle: string
    thumbnailUrl: string
    positionMs: number
    durationMs: number
    isPlaying: boolean
    playbackSpeed: number
    isMusic: boolean
    isLocal: boolean
    streamUrl: string
    timestamp: number
}

type RoomFrame = Record<string, any> & { type: string }
type RoomSnapshotListener = (state: ShareTogetherRoomState) => void
type ReactionListener = (emoji: string, senderName: string) => void

const initialState = (): ShareTogetherRoomState => ({
    roomCode: null,
    memberId: null,
    hostId: null,
    isHost: false,
    members: [],
    messages: [],
    mode: 'PARTY',
    connectedRelays: 0,
    connecting: false,
    error: null,
    remoteMedia: null,
    remoteMediaSenderId: null,
})

const normalizeCode = (value: string) => {
    const upper = value.trim().toUpperCase()
    return upper.replace(/^OT-?/, '').replace(/[^A-Z0-9]/g, '')
}

const base64 = (value: Uint8Array) => {
    let binary = ''
    value.forEach((byte) => { binary += String.fromCharCode(byte) })
    return btoa(binary)
}

const fromBase64 = (value: string) => {
    const binary = atob(value)
    return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

const toHex = (value: Uint8Array) => Array.from(value, (byte) => byte.toString(16).padStart(2, '0')).join('')

async function digest(value: string) {
    return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))
}

async function deriveRoomCredentials(roomCode: string) {
    const normalized = normalizeCode(roomCode)
    const tag = toHex(await digest(`${ROOM_TAG_PREFIX}${normalized}`)).slice(0, 32)
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(normalized), 'PBKDF2', false, ['deriveKey'])
    const key = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', hash: 'SHA-256', salt: ROOM_SALT, iterations: 20_000 },
        material,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
    )
    return { tag, key }
}

async function sealFrame(frame: RoomFrame, key: CryptoKey, tag: string) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(tag), tagLength: 128 },
        key,
        new TextEncoder().encode(JSON.stringify(frame)),
    )
    const payload = new Uint8Array(iv.length + encrypted.byteLength)
    payload.set(iv)
    payload.set(new Uint8Array(encrypted), iv.length)
    return base64(payload)
}

async function openFrame(content: string, key: CryptoKey, tag: string): Promise<RoomFrame | null> {
    try {
        const payload = fromBase64(content)
        if (payload.length < 28) return null
        const cleartext = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: payload.slice(0, 12), additionalData: new TextEncoder().encode(tag), tagLength: 128 },
            key,
            payload.slice(12),
        )
        return JSON.parse(new TextDecoder().decode(cleartext)) as RoomFrame
    } catch {
        return null
    }
}

function generateRoomCode() {
    const random = crypto.getRandomValues(new Uint8Array(8))
    const code = Array.from(random, (value) => ROOM_CODE_ALPHABET[value % ROOM_CODE_ALPHABET.length])
    return `OT-${code.slice(0, 4).join('')}-${code.slice(4).join('')}`
}

export class ShareTogetherClient {
    private state = initialState()
    private secretKey: Uint8Array | null = null
    private readonly seenEvents = new Set<string>()
    private readonly sockets = new Map<string, WebSocket>()
    private readonly retryTimers = new Map<string, number>()
    private readonly retryCounts = new Map<string, number>()
    private readonly listener: RoomSnapshotListener
    private readonly reactionListener: ReactionListener
    private secret: CryptoKey | null = null
    private tag = ''
    private closed = false
    private joinTimer: number | undefined
    private hostHeartbeat: number | undefined
    private memberHeartbeat: number | undefined
    private joinResolver: ((joined: boolean) => void) | null = null

    constructor(listener: RoomSnapshotListener, reactionListener: ReactionListener) {
        this.listener = listener
        this.reactionListener = reactionListener
    }

    snapshot() {
        return this.state
    }

    async createRoom(name: string) {
        await this.start(generateRoomCode(), name, true)
    }

    async joinRoom(roomCode: string, name: string) {
        await this.start(roomCode, name, false)
        this.joinResolver = (joined) => {
            if (!joined) {
                void this.leaveRoom().then(() => this.setState({ error: 'Could not find an active host. Check the room code and try again.' }))
            }
        }
        this.sendJoin()
        this.joinTimer = window.setInterval(() => this.sendJoin(), 1500)
        this.memberHeartbeat = window.setInterval(() => this.publish({ type: 'heartbeat', member: this.member() }), 8000)
        window.setTimeout(() => {
            if (this.joinResolver) {
                this.joinResolver(false)
                this.joinResolver = null
            }
        }, 15_000)
    }

    private async start(roomCode: string, name: string, isHost: boolean) {
        this.closeTransport()
        this.closed = false
        const { generateSecretKey } = await import('nostr-tools/pure')
        this.secretKey = generateSecretKey()
        const cleanedCode = roomCode.trim().toUpperCase()
        const { key, tag } = await deriveRoomCredentials(cleanedCode)
        this.secret = key
        this.tag = tag
        const memberId = crypto.randomUUID()
        const member: ShareTogetherMember = {
            id: memberId,
            name: name.trim() || 'Guest',
            avatarId: 0,
            isHost,
            isMuted: true,
            isSpeaking: false,
            joinedAt: Date.now(),
        }
        this.setState({
            ...initialState(),
            roomCode: cleanedCode,
            memberId,
            hostId: isHost ? memberId : null,
            isHost,
            members: [member],
            connecting: true,
        })
        RELAYS.forEach((relay) => this.connectRelay(relay))
        if (isHost) {
            this.hostHeartbeat = window.setInterval(() => this.publishRoomState(), 1500)
        }
    }

    private connectRelay(url: string) {
        if (this.closed) return
        const socket = new WebSocket(url)
        this.sockets.set(url, socket)
        socket.onopen = () => {
            this.retryCounts.set(url, 0)
            socket.send(JSON.stringify(['REQ', 'opentube_room', { '#d': [this.tag], kinds: [ROOM_KIND] }]))
            this.setState({ connectedRelays: this.connectedCount(), connecting: false, error: null })
        }
        socket.onmessage = (event) => { void this.receive(event.data) }
        socket.onerror = () => socket.close()
        socket.onclose = () => {
            if (this.sockets.get(url) === socket) this.sockets.delete(url)
            this.setState({ connectedRelays: this.connectedCount(), connecting: this.connectedCount() === 0 })
            if (this.closed) return
            const attempt = (this.retryCounts.get(url) ?? 0) + 1
            this.retryCounts.set(url, attempt)
            const backoff = Math.min(30_000, 1000 * 2 ** Math.min(attempt, 5))
            const timer = window.setTimeout(() => this.connectRelay(url), backoff)
            this.retryTimers.set(url, timer)
        }
    }

    private async receive(data: unknown) {
        if (typeof data !== 'string' || !this.secret) return
        let message: unknown
        try { message = JSON.parse(data) } catch { return }
        if (!Array.isArray(message) || message[0] !== 'EVENT' || typeof message[2] !== 'object' || !message[2]) return
        const event = message[2] as { id?: string; kind?: number; tags?: string[][]; content?: string; pubkey?: string; sig?: string; created_at?: number }
        if (event.kind !== ROOM_KIND || !Array.isArray(event.tags) || typeof event.id !== 'string' || this.seenEvents.has(event.id)) return
        const { verifyEvent } = await import('nostr-tools/pure')
        try {
            if (!verifyEvent(event as Parameters<typeof verifyEvent>[0])) return
        } catch {
            return
        }
        if (!event.tags.some((tag) => tag[0] === 'd' && tag[1] === this.tag)) return
        this.seenEvents.add(event.id)
        if (this.seenEvents.size > 2000) this.seenEvents.delete(this.seenEvents.values().next().value as string)
        const frame = await openFrame(event.content ?? '', this.secret, this.tag)
        if (frame) this.handleFrame(frame)
    }

    private handleFrame(frame: RoomFrame) {
        const memberId = this.state.memberId
        if (!memberId) return
        switch (frame.type) {
            case 'join':
                if (this.state.isHost && frame.member?.id && !this.state.members.some((member) => member.id === frame.member.id)) {
                    this.setState({ members: [...this.state.members, frame.member] })
                    this.publishRoomState()
                }
                break
            case 'heartbeat':
                if (this.state.isHost && frame.member?.id) {
                    const exists = this.state.members.some((member) => member.id === frame.member.id)
                    if (!exists) this.setState({ members: [...this.state.members, frame.member] })
                    this.publishRoomState()
                }
                break
            case 'room_state':
                if (frame.roomCode !== this.state.roomCode || typeof frame.hostId !== 'string') break
                this.setState({ hostId: frame.hostId, mode: frame.controlMode === 'HOST_DJ' ? 'HOST_DJ' : 'PARTY', members: Array.isArray(frame.members) ? frame.members : [], remoteMedia: frame.mediaState ?? null, remoteMediaSenderId: frame.hostId })
                if (!this.state.isHost && frame.members?.some((member: ShareTogetherMember) => member.id === memberId)) {
                    this.setState({ connecting: false })
                    if (this.joinResolver) this.joinResolver(true)
                    this.joinResolver = null
                    if (this.joinTimer) window.clearInterval(this.joinTimer)
                    this.joinTimer = undefined
                }
                break
            case 'update_control_mode':
                if (frame.memberId === this.state.hostId) this.setState({ mode: frame.mode === 'HOST_DJ' ? 'HOST_DJ' : 'PARTY' })
                break
            case 'chat':
                if (frame.message?.id && !this.state.messages.some((item) => item.id === frame.message.id)) {
                    this.setState({ messages: [...this.state.messages, frame.message] })
                    if (this.state.isHost && frame.message.senderId !== 'system' && !this.state.members.some((member) => member.id === frame.message.senderId)) {
                        this.setState({ members: [...this.state.members, { id: frame.message.senderId, name: frame.message.senderName, avatarId: frame.message.senderAvatarId ?? 0, isHost: false, isMuted: true, isSpeaking: false, joinedAt: Date.now() }] })
                    }
                }
                break
            case 'reaction':
                if (frame.reaction?.id) this.reactionListener(frame.reaction.emoji, frame.reaction.senderName)
                break
            case 'sync_media': {
                const allowed = this.state.mode === 'HOST_DJ'
                    ? frame.memberId === this.state.hostId
                    : frame.memberId === this.state.hostId || this.state.members.some((member) => member.id === frame.memberId)
                if (allowed && frame.mediaState?.mediaId) this.setState({ remoteMedia: frame.mediaState, remoteMediaSenderId: frame.memberId })
                break
            }
            case 'leave':
                if (this.state.isHost) {
                    this.setState({ members: this.state.members.filter((member) => member.id !== frame.memberId) })
                    this.publishRoomState()
                }
                break
        }
    }

    private member(): ShareTogetherMember {
        const member = this.state.members.find((candidate) => candidate.id === this.state.memberId)
        if (!member) throw new Error('Room member state is unavailable')
        return member
    }

    private async publish(frame: RoomFrame) {
        if (!this.secret || !this.tag || !this.secretKey) return
        const { finalizeEvent } = await import('nostr-tools/pure')
        const content = await sealFrame(frame, this.secret, this.tag)
        const event = finalizeEvent({
            kind: ROOM_KIND,
            created_at: Math.floor(Date.now() / 1000),
            tags: [['d', this.tag]],
            content,
        }, this.secretKey)
        this.seenEvents.add(event.id)
        const payload = JSON.stringify(['EVENT', event])
        this.sockets.forEach((socket) => {
            if (socket.readyState === WebSocket.OPEN) socket.send(payload)
        })
    }

    private publishRoomState() {
        if (!this.state.isHost || !this.state.roomCode || !this.state.memberId) return
        void this.publish({
            type: 'room_state',
            roomCode: this.state.roomCode,
            hostId: this.state.memberId,
            members: this.state.members,
            controlMode: this.state.mode,
            mediaState: null,
        })
    }

    private sendJoin() {
        if (!this.state.roomCode || !this.state.memberId) return
        void this.publish({ type: 'join', member: this.member(), roomCode: this.state.roomCode })
    }

    async sendChat(text: string) {
        if (this.connectedCount() === 0) {
            this.setState({ error: 'No room relay is connected yet. Wait for a connection and try again.' })
            return
        }
        const message: ShareTogetherChatMessage = {
            id: crypto.randomUUID(),
            senderId: this.state.memberId ?? '',
            senderName: this.member().name,
            senderAvatarId: 0,
            text: text.trim(),
            isSystem: false,
            timestamp: Date.now(),
        }
        this.setState({ messages: [...this.state.messages, message] })
        await this.publish({ type: 'chat', message })
    }

    async sendReaction(emoji: string) {
        if (this.connectedCount() === 0) {
            this.setState({ error: 'No room relay is connected yet. Wait for a connection and try again.' })
            return
        }
        await this.publish({
            type: 'reaction',
            reaction: { id: crypto.randomUUID(), emoji, senderName: this.member().name, timestamp: Date.now() },
        })
        this.reactionListener(emoji, this.member().name)
    }

    async setControlMode(mode: 'HOST_DJ' | 'PARTY') {
        if (!this.state.isHost || !this.state.memberId) return
        this.setState({ mode })
        await this.publish({ type: 'update_control_mode', mode, memberId: this.state.memberId })
        this.publishRoomState()
    }

    async broadcastMediaState(mediaState: SyncMediaState) {
        if (!this.state.memberId || (!this.state.isHost && this.state.mode === 'HOST_DJ')) return
        await this.publish({ type: 'sync_media', mediaState, memberId: this.state.memberId })
    }

    async leaveRoom() {
        if (this.state.memberId) await this.publish({ type: 'leave', memberId: this.state.memberId })
        this.closeTransport()
        this.closed = true
        this.secret = null
        this.secretKey = null
        this.joinResolver = null
        this.setState(initialState())
    }

    private closeTransport() {
        this.closed = true
        if (this.joinTimer) window.clearInterval(this.joinTimer)
        if (this.hostHeartbeat) window.clearInterval(this.hostHeartbeat)
        if (this.memberHeartbeat) window.clearInterval(this.memberHeartbeat)
        this.joinTimer = undefined
        this.hostHeartbeat = undefined
        this.memberHeartbeat = undefined
        this.retryTimers.forEach((timer) => window.clearTimeout(timer))
        this.retryTimers.clear()
        this.sockets.forEach((socket) => socket.close(1000, 'Leaving room'))
        this.sockets.clear()
    }

    private connectedCount() {
        return [...this.sockets.values()].filter((socket) => socket.readyState === WebSocket.OPEN).length
    }

    private setState(update: Partial<ShareTogetherRoomState>) {
        this.state = { ...this.state, ...update }
        this.listener(this.state)
    }
}

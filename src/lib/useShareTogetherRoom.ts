import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChatMessage, FloatingReaction } from '@/lib/webPlayerStore'
import { ShareTogetherClient, ShareTogetherRoomState, SyncMediaState } from '@/lib/shareTogetherClient'

const emptyRoom: ShareTogetherRoomState = {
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
}

export function useShareTogetherRoom() {
    const [room, setRoom] = useState(emptyRoom)
    const [reactions, setReactions] = useState<FloatingReaction[]>([])
    const clientRef = useRef<ShareTogetherClient | null>(null)

    const getClient = useCallback(() => {
        if (!clientRef.current) {
            clientRef.current = new ShareTogetherClient(setRoom, (emoji) => {
                const id = crypto.randomUUID()
                setReactions((current) => [...current, { id, emoji, x: Math.random() * 80 + 10 }])
                window.setTimeout(() => setReactions((current) => current.filter((reaction) => reaction.id !== id)), 2500)
            })
        }
        return clientRef.current
    }, [])

    const createRoom = useCallback(async (name: string) => {
        await getClient().createRoom(name)
    }, [getClient])

    const joinRoom = useCallback(async (code: string, name: string) => {
        await getClient().joinRoom(code, name)
    }, [getClient])

    const leaveRoom = useCallback(() => {
        clientRef.current?.leaveRoom()
        clientRef.current = null
    }, [])

    const sendChat = useCallback(async (text: string) => {
        await clientRef.current?.sendChat(text)
    }, [])

    const sendReaction = useCallback(async (emoji: string) => {
        await clientRef.current?.sendReaction(emoji)
    }, [])

    const setControlMode = useCallback(async (mode: 'HOST_DJ' | 'PARTY') => {
        await clientRef.current?.setControlMode(mode)
    }, [])

    const broadcastMediaState = useCallback(async (mediaState: SyncMediaState) => {
        await clientRef.current?.broadcastMediaState(mediaState)
    }, [])

    useEffect(() => () => { void clientRef.current?.leaveRoom() }, [])

    const messages: ChatMessage[] = room.messages.map((message) => ({
        id: message.id,
        sender: message.senderName,
        text: message.text,
        timestamp: new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSelf: message.senderId === room.memberId,
    }))

    return { room, messages, reactions, createRoom, joinRoom, leaveRoom, sendChat, sendReaction, setControlMode, broadcastMediaState }
}

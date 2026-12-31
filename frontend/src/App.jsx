import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { ACCENT_THEMES, WALLPAPERS } from './data/mockData'
import { createStompClient, api, getSavedToken, saveToken } from './lib/api'
import { useIsMobile } from './lib/useIsMobile'
import { primeMediaCache } from './lib/mediaUtils'
import {
  unlockAudio,
  playSend,
  playReceive,
  startRingback,
  startRingtone,
  playCallOffline,
  playCallConnected,
  playCallEnd,
} from './lib/soundEngine'
import AuthPage from './components/AuthPage'
import NavRail from './components/NavRail'
import ConversationList from './components/ConversationList'
import ChatCanvas from './components/ChatCanvas'
import InfoDrawer from './components/InfoDrawer'
import SettingsView from './components/SettingsView'
import NewChatModal from './components/NewChatModal'
import AdminView from './components/AdminView'
import CallOverlay from './components/CallOverlay'
import { ContactsView, StarredView, ProfileView } from './components/SideViews'

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
}

function formatTime(isoOrNow) {
  const date = isoOrNow ? new Date(isoOrNow) : new Date()
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function initials(name) {
  if (!name) return 'U'
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

function isConvMuted(conv) {
  return Boolean(
    conv?.mutedUntil === 'always' ||
      (typeof conv?.mutedUntil === 'number' && conv.mutedUntil > Date.now()),
  )
}

function playMessageChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(660, now)
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.24)
    setTimeout(() => ctx.close().catch(() => {}), 350)
  } catch {
    // Browser autoplay policy may block until first user gesture
  }
}

function mapMessageFromApi(msg, currentUserId, defaultStatus = 'delivered') {
  const msgType = (msg.msgType || 'TEXT').toUpperCase()
  const kind = msgType === 'IMAGE' ? 'image' : msgType === 'AUDIO' ? 'voice' : undefined
  return {
    id: msg.id,
    clientMsgId: msg.clientMsgId || null,
    senderId: msg.senderId === currentUserId ? 'me' : msg.senderId,
    senderName: msg.senderName,
    content: msg.content,
    msgType,
    kind,
    mediaMime: msg.mediaMime || null,
    mediaDurationMs: msg.mediaDurationMs || null,
    mediaUrl: msg.mediaUrl || null,
    localUrl: msg.localUrl || null,
    avatar: initials(msg.senderName),
    time: formatTime(msg.createdAt),
    date: 'Today',
    status: defaultStatus,
    reactions: {},
  }
}

function mapConversationFromApi(c, me, mappedContacts, onlineSet) {
  const otherMemberIds = (c.memberIds || []).filter((id) => id !== me.id)
  const otherContact =
    c.type === 'DIRECT'
      ? mappedContacts.find((u) => otherMemberIds.includes(u.id))
      : null
  const displayName =
    c.type === 'GROUP'
      ? c.name || 'Group'
      : otherContact?.name || 'Direct chat'
  const convMembers =
    c.type === 'GROUP'
      ? [
          { id: 'me', name: me.displayName, role: me.role, avatar: initials(me.displayName), online: true },
          ...mappedContacts.filter((u) => otherMemberIds.includes(u.id)),
        ]
      : [
          { id: 'me', name: me.displayName, role: me.role, avatar: initials(me.displayName), online: true },
          ...(otherContact ? [otherContact] : []),
        ]
  const isOnline =
    c.type === 'GROUP'
      ? otherMemberIds.some((id) => onlineSet.has(id))
      : Boolean(otherContact && onlineSet.has(otherContact.id))
  const lastAtMs = c.lastMessageAt ? new Date(c.lastMessageAt).getTime() : c.createdAt ? new Date(c.createdAt).getTime() : 0

  return {
    id: c.id,
    type: c.type,
    name: displayName,
    readOnly: Boolean(c.readOnly),
    otherUserId: otherContact?.id || null,
    memberIds: c.memberIds || [],
    avatar: initials(displayName),
    grad: '',
    pinned: false,
    unread: 0,
    online: isOnline,
    subtitle: c.type === 'GROUP' ? `${convMembers.length} members` : isOnline ? 'Online' : 'Offline',
    typingUsers: [],
    members: convMembers,
    messages: [],
    lastMessage: c.lastMessage || '',
    lastMessageIsMe: Boolean(c.lastMessage && c.lastMessageSenderId === me.id),
    lastMessageStatus: 'delivered',
    lastMessageTime: c.lastMessage ? formatTime(c.lastMessageAt) : '',
    lastMessageAt: lastAtMs,
  }
}

function dedupeConversations(list) {
  const seenIds = new Set()
  const seenDirectPartners = new Set()
  return list.filter((conv) => {
    if (seenIds.has(conv.id)) return false
    seenIds.add(conv.id)
    if (conv.type === 'DIRECT' && conv.otherUserId) {
      if (seenDirectPartners.has(conv.otherUserId)) return false
      seenDirectPartners.add(conv.otherUserId)
    }
    return true
  })
}

export default function App() {
  const [booting, setBooting] = useState(true)
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [contacts, setContacts] = useState([])
  const [onlineIds, setOnlineIds] = useState(new Set())

  const [activeView, setActiveView] = useState('chats')
  const [theme, setTheme] = useState(() => localStorage.getItem('jawais_theme') || 'dark')
  const [wargTheme, setWargTheme] = useState(() => localStorage.getItem('warg_theme_enabled') !== 'false')
  const [accentId, setAccentId] = useState(() => {
    const saved = localStorage.getItem('jawais_accent')
    return ACCENT_THEMES.some((a) => a.id === saved) ? saved : 'sage'
  })
  const [wallpaperId, setWallpaperId] = useState(() => localStorage.getItem('jawais_wp') || 'pure')
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState(null)
  const [wallpaperBlur, setWallpaperBlur] = useState(0)
  const [wallpaperDim, setWallpaperDim] = useState(0)
  const [bubbleStyle, setBubbleStyle] = useState('glass')
  const [density, setDensity] = useState('cozy')
  const [prefs, setPrefs] = useState({
    sounds: true,
    desktopAlerts: true,
    showPreview: true,
    readReceipts: true,
    typingIndicator: true,
    showOnline: true,
  })

  const [conversations, setConversations] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [drafts, setDrafts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('warg_drafts') || '{}')
    } catch {
      return {}
    }
  })
  const [blockedNames, setBlockedNames] = useState([])
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const isMobile = useIsMobile()
  const [mobileChatOpen, setMobileChatOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [newChatOpen, setNewChatOpen] = useState(false)
  const [toasts, setToasts] = useState([])

  // Real WebRTC Audio / Video Call state + Call Privacy Permissions
  const [call, setCall] = useState(null)
  const [localStream, setLocalStream] = useState(null)
  const [remoteStream, setRemoteStream] = useState(null)
  const [micMuted, setMicMuted] = useState(false)
  const [camOff, setCamOff] = useState(false)
  const [facingMode, setFacingMode] = useState('user')
  const [remoteVideoFilter, setRemoteVideoFilter] = useState('none')
  const [callPolicy, setCallPolicy] = useState('ALLOWLIST')
  const [allowedCallerIds, setAllowedCallerIds] = useState([])
  const [canCallUserIds, setCanCallUserIds] = useState(() => new Set())
  const [callPermRequests, setCallPermRequests] = useState([])

  const canCallUserIdsRef = useRef(canCallUserIds)
  useEffect(() => { canCallUserIdsRef.current = canCallUserIds }, [canCallUserIds])

  const callRef = useRef(null)
  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const iceQueueRef = useRef([])
  const stopRingRef = useRef(null)
  const callTimeoutRef = useRef(null)
  const callDismissRef = useRef(null)

  useEffect(() => { callRef.current = call }, [call])

  // Unlock Web Audio API on first user gesture so sounds & ringtones play seamlessly on phone & laptop
  useEffect(() => {
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  const stopCallAudio = useCallback(() => {
    if (stopRingRef.current) {
      stopRingRef.current()
      stopRingRef.current = null
    }
    clearTimeout(callTimeoutRef.current)
    callTimeoutRef.current = null
  }, [])

  const teardownCallMedia = useCallback(() => {
    stopCallAudio()
    if (pcRef.current) {
      try { pcRef.current.close() } catch {}
      pcRef.current = null
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop())
      localStreamRef.current = null
    }
    iceQueueRef.current = []
    setLocalStream(null)
    setRemoteStream(null)
    setMicMuted(false)
    setCamOff(false)
    setRemoteVideoFilter('none')
  }, [stopCallAudio])

  const finishCallWithStatus = useCallback((statusLabel, delayMs = 1800) => {
    teardownCallMedia()
    clearTimeout(callDismissRef.current)
    setCall((prev) => (prev ? { ...prev, status: statusLabel } : null))
    callDismissRef.current = setTimeout(() => setCall(null), delayMs)
  }, [teardownCallMedia])

  const sendCallSignal = useCallback((payload) => {
    if (!stompRef.current?.connected) return
    stompRef.current.publish({
      destination: '/app/calls/signal',
      body: JSON.stringify(payload),
    })
  }, [])

  const buildPeerConnection = useCallback((callId, conversationId, targetUserId, callType) => {
    const pc = new RTCPeerConnection(RTC_CONFIG)
    const inbound = new MediaStream()
    setRemoteStream(inbound)

    pc.ontrack = (ev) => {
      ev.streams[0]?.getTracks().forEach((track) => inbound.addTrack(track))
      if (!ev.streams.length && ev.track) inbound.addTrack(ev.track)
      setRemoteStream(new MediaStream(inbound.getTracks()))
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        sendCallSignal({
          type: 'ICE',
          conversationId,
          targetUserId,
          callId,
          callType,
          candidate: ev.candidate.toJSON(),
        })
      }
    }

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        if (callRef.current?.callId === callId) {
          if (prefsRef.current.sounds) playCallEnd()
          finishCallWithStatus('ended', 1200)
        }
      }
    }

    pcRef.current = pc
    return pc
  }, [sendCallSignal, finishCallWithStatus])

  const flushIceQueue = useCallback(async () => {
    const pc = pcRef.current
    if (!pc || !pc.remoteDescription) return
    const pending = [...iceQueueRef.current]
    iceQueueRef.current = []
    for (const c of pending) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(c))
      } catch {}
    }
  }, [])

  const handleIncomingCallSignal = useCallback(async (conversationId, data) => {
    const sigType = (data.type || '').toUpperCase()
    const current = callRef.current

    if (sigType === 'OFFER') {
      // Already on another call -> reply BUSY
      if (current && !['offline', 'busy', 'declined', 'missed', 'ended'].includes(current.status)) {
        sendCallSignal({
          type: 'BUSY',
          conversationId,
          targetUserId: data.fromUserId,
          callId: data.callId,
          callType: data.callType,
        })
        return
      }
      clearTimeout(callDismissRef.current)
      stopCallAudio()
      iceQueueRef.current = []
      const incoming = {
        callId: data.callId,
        conversationId,
        peerUserId: data.fromUserId,
        peerName: data.fromName || 'Incoming caller',
        callType: data.callType || 'AUDIO',
        direction: 'in',
        status: 'incoming',
        offerSdp: data.sdp,
      }
      setCall(incoming)
      callRef.current = incoming
      if (prefsRef.current.sounds) stopRingRef.current = startRingtone()
      callTimeoutRef.current = setTimeout(() => {
        if (callRef.current?.callId === data.callId && callRef.current?.status === 'incoming') {
          if (prefsRef.current.sounds) playCallEnd()
          finishCallWithStatus('missed', 1500)
        }
      }, 35000)
      return
    }

    if (!current || (data.callId && current.callId !== data.callId)) return

    if (sigType === 'PERMISSION_DENIED') {
      stopCallAudio()
      teardownCallMedia()
      if (prefsRef.current.sounds) playCallOffline()
      setCall((prev) =>
        prev
          ? {
              ...prev,
              status: 'permission_denied',
              reason: data.reason || 'Call permission required',
              canRequest: Boolean(data.canRequest),
            }
          : null,
      )
      return
    }

    if (sigType === 'OFFLINE') {
      if (prefsRef.current.sounds) playCallOffline()
      finishCallWithStatus('offline', 2200)
      return
    }

    if (sigType === 'BUSY') {
      if (prefsRef.current.sounds) playCallOffline()
      finishCallWithStatus('busy', 2200)
      return
    }

    if (sigType === 'REJECT') {
      if (prefsRef.current.sounds) playCallEnd()
      finishCallWithStatus('declined', 1600)
      return
    }

    if (sigType === 'END' || sigType === 'CANCEL') {
      if (prefsRef.current.sounds) playCallEnd()
      finishCallWithStatus('ended', 1200)
      return
    }

    if (sigType === 'ANSWER' && pcRef.current && data.sdp) {
      stopCallAudio()
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.sdp))
        await flushIceQueue()
        setCall((prev) => (prev ? { ...prev, status: 'connected', connectedAt: Date.now() } : null))
        if (prefsRef.current.sounds) playCallConnected()
      } catch {
        finishCallWithStatus('ended', 1200)
      }
      return
    }

    if (sigType === 'FILTER') {
      if (data.reason) setRemoteVideoFilter(data.reason)
      return
    }

    if (sigType === 'ICE' && data.candidate) {
      if (pcRef.current && pcRef.current.remoteDescription) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate))
        } catch {}
      } else {
        iceQueueRef.current.push(data.candidate)
      }
    }
  }, [sendCallSignal, stopCallAudio, finishCallWithStatus, flushIceQueue])

  const handleStartCall = useCallback(async (callType = 'AUDIO') => {
    const conv = conversationsRef.current.find((c) => c.id === selectedIdRef.current)
    if (!conv || conv.type !== 'DIRECT' || !conv.otherUserId) return

    unlockAudio()
    clearTimeout(callDismissRef.current)
    const callId = `call-${crypto.randomUUID?.() || Date.now()}`
    const targetUserId = conv.otherUserId

    // 1. Client-side privacy check: show permission screen immediately without touching mic/camera
    if (!canCallUserIdsRef.current.has(targetUserId)) {
      setCall({
        callId,
        conversationId: conv.id,
        peerUserId: targetUserId,
        peerName: conv.name,
        callType,
        direction: 'out',
        status: 'permission_denied',
        reason: 'Approval required to call',
        canRequest: true,
      })
      if (prefsRef.current.sounds) playCallOffline()
      return
    }

    // 2. Instant client-side offline gate: NEVER ring an offline user
    if (!onlineIdsRef.current.has(targetUserId)) {
      const offlineCall = {
        callId,
        conversationId: conv.id,
        peerUserId: targetUserId,
        peerName: conv.name,
        callType,
        direction: 'out',
        status: 'offline',
      }
      setCall(offlineCall)
      if (prefsRef.current.sounds) playCallOffline()
      callDismissRef.current = setTimeout(() => setCall(null), 2200)
      return
    }

    try {
      const videoConstraint =
        callType === 'VIDEO'
          ? isMobileRef.current
            ? { facingMode: 'user' }
            : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }
          : false
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: videoConstraint,
      })
      localStreamRef.current = stream
      setLocalStream(stream)
      setFacingMode('user')
      setMicMuted(false)
      setCamOff(false)

      const outgoing = {
        callId,
        conversationId: conv.id,
        peerUserId: targetUserId,
        peerName: conv.name,
        callType,
        direction: 'out',
        status: 'outgoing',
      }
      setCall(outgoing)
      callRef.current = outgoing
      if (prefsRef.current.sounds) stopRingRef.current = startRingback()

      const pc = buildPeerConnection(callId, conv.id, targetUserId, callType)
      stream.getTracks().forEach((track) => pc.addTrack(track, stream))

      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      sendCallSignal({
        type: 'OFFER',
        conversationId: conv.id,
        targetUserId,
        callId,
        callType,
        sdp: offer,
      })

      callTimeoutRef.current = setTimeout(() => {
        if (callRef.current?.callId === callId && callRef.current?.status === 'outgoing') {
          sendCallSignal({
            type: 'CANCEL',
            conversationId: conv.id,
            targetUserId,
            callId,
            callType,
          })
          if (prefsRef.current.sounds) playCallEnd()
          finishCallWithStatus('missed', 1600)
        }
      }, 35000)
    } catch {
      finishCallWithStatus('ended', 1200)
    }
  }, [buildPeerConnection, sendCallSignal, finishCallWithStatus])

  const handleAcceptCall = useCallback(async () => {
    const current = callRef.current
    if (!current || current.status !== 'incoming') return
    unlockAudio()
    stopCallAudio()
    try {
      const videoConstraint =
        current.callType === 'VIDEO'
          ? isMobileRef.current
            ? { facingMode: 'user' }
            : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }
          : false
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: videoConstraint,
      })
      localStreamRef.current = stream
      setLocalStream(stream)
      setFacingMode('user')
      setMicMuted(false)
      setCamOff(false)

      const pc = buildPeerConnection(
        current.callId,
        current.conversationId,
        current.peerUserId,
        current.callType,
      )
      stream.getTracks().forEach((track) => pc.addTrack(track, stream))

      await pc.setRemoteDescription(new RTCSessionDescription(current.offerSdp))
      await flushIceQueue()

      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)

      sendCallSignal({
        type: 'ANSWER',
        conversationId: current.conversationId,
        targetUserId: current.peerUserId,
        callId: current.callId,
        callType: current.callType,
        sdp: answer,
      })

      setCall((prev) => (prev ? { ...prev, status: 'connected', connectedAt: Date.now() } : null))
      if (prefsRef.current.sounds) playCallConnected()
    } catch {
      sendCallSignal({
        type: 'REJECT',
        conversationId: current.conversationId,
        targetUserId: current.peerUserId,
        callId: current.callId,
        callType: current.callType,
      })
      finishCallWithStatus('ended', 1200)
    }
  }, [stopCallAudio, buildPeerConnection, flushIceQueue, sendCallSignal, finishCallWithStatus])

  const handleDeclineCall = useCallback(() => {
    const current = callRef.current
    if (!current) return
    sendCallSignal({
      type: 'REJECT',
      conversationId: current.conversationId,
      targetUserId: current.peerUserId,
      callId: current.callId,
      callType: current.callType,
    })
    if (prefsRef.current.sounds) playCallEnd()
    finishCallWithStatus('declined', 1000)
  }, [sendCallSignal, finishCallWithStatus])

  const handleHangupCall = useCallback(() => {
    const current = callRef.current
    if (!current) return
    if (['offline', 'permission_denied', 'permission_sent', 'busy', 'declined', 'missed', 'ended'].includes(current.status)) {
      clearTimeout(callDismissRef.current)
      teardownCallMedia()
      setCall(null)
      return
    }
    sendCallSignal({
      type: current.status === 'outgoing' ? 'CANCEL' : 'END',
      conversationId: current.conversationId,
      targetUserId: current.peerUserId,
      callId: current.callId,
      callType: current.callType,
    })
    if (prefsRef.current.sounds) playCallEnd()
    finishCallWithStatus('ended', 900)
  }, [sendCallSignal, teardownCallMedia, finishCallWithStatus])

  const handleToggleMic = useCallback(() => {
    const stream = localStreamRef.current
    if (!stream) return
    const next = !micMuted
    stream.getAudioTracks().forEach((t) => { t.enabled = !next })
    setMicMuted(next)
  }, [micMuted])

  const handleToggleCam = useCallback(() => {
    const stream = localStreamRef.current
    if (!stream) return
    const next = !camOff
    stream.getVideoTracks().forEach((t) => { t.enabled = !next })
    setCamOff(next)
  }, [camOff])

  const handleChangeCallPolicy = useCallback(async (nextPolicy) => {
    setCallPolicy(nextPolicy)
    try {
      await api.updateCallPolicy(nextPolicy)
    } catch {
      api.getCallPermissions().then((p) => p?.policy && setCallPolicy(p.policy)).catch(() => {})
    }
  }, [])

  const handleToggleCallPermission = useCallback(async (targetUserId, allow) => {
    setAllowedCallerIds((prev) =>
      allow ? (prev.includes(targetUserId) ? prev : [...prev, targetUserId]) : prev.filter((id) => id !== targetUserId),
    )
    setCallPermRequests((prev) => prev.filter((r) => r.requesterId !== targetUserId))
    try {
      if (allow) await api.grantCallPermission(targetUserId)
      else await api.revokeCallPermission(targetUserId)
    } catch {
      // Revert on failure
      api.getCallPermissions()
        .then((p) => {
          if (p?.allowedCallerIds) setAllowedCallerIds(p.allowedCallerIds)
        })
        .catch(() => {})
    }
  }, [])

  const handleRequestCallPermission = useCallback(async (targetUserId) => {
    try {
      await api.requestCallPermission(targetUserId)
      setCall((prev) => (prev ? { ...prev, status: 'permission_sent', canRequest: false } : null))
      clearTimeout(callDismissRef.current)
      callDismissRef.current = setTimeout(() => setCall(null), 1800)
    } catch (err) {
      setCall((prev) =>
        prev
          ? {
              ...prev,
              status: 'permission_denied',
              reason: err.message || 'Calls are disabled by this user',
              canRequest: false,
            }
          : null,
      )
    }
  }, [])

  const handleChangeCallFilter = useCallback((filterId) => {
    const current = callRef.current
    if (!current || !stompRef.current?.connected) return
    sendCallSignal({
      type: 'FILTER',
      conversationId: current.conversationId,
      targetUserId: current.peerUserId,
      callId: current.callId,
      callType: current.callType,
      reason: filterId,
    })
  }, [sendCallSignal])

  const handleSwitchCamera = useCallback(async () => {
    const stream = localStreamRef.current
    const pc = pcRef.current
    if (!stream || !pc) return
    const nextFacing = facingMode === 'user' ? 'environment' : 'user'
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing },
      })
      const newTrack = nextStream.getVideoTracks()[0]
      const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
      if (sender && newTrack) await sender.replaceTrack(newTrack)
      stream.getVideoTracks().forEach((t) => {
        t.stop()
        stream.removeTrack(t)
      })
      stream.addTrack(newTrack)
      setLocalStream(new MediaStream(stream.getTracks()))
      setFacingMode(nextFacing)
    } catch {}
  }, [facingMode])

  const stompRef = useRef(null)
  const userSubRef = useRef(null)
  const presenceSubRef = useRef(null)
  const [stompConnected, setStompConnected] = useState(false)

  // Always-fresh refs so persistent STOMP listeners never suffer stale closures
  const userRef = useRef(user)
  const contactsRef = useRef(contacts)
  const onlineIdsRef = useRef(onlineIds)
  const conversationsRef = useRef(conversations)
  const selectedIdRef = useRef(selectedId)
  const activeViewRef = useRef(activeView)
  const prefsRef = useRef(prefs)
  const blockedNamesRef = useRef(blockedNames)
  const isMobileRef = useRef(isMobile)
  const mobileChatOpenRef = useRef(mobileChatOpen)
  const typingTimersRef = useRef(new Map())
  const toastTimersRef = useRef(new Map())
  const pendingTypingRef = useRef(null)
  const mobileHideTimerRef = useRef(null)

  useEffect(() => { userRef.current = user }, [user])
  useEffect(() => { contactsRef.current = contacts }, [contacts])
  useEffect(() => { onlineIdsRef.current = onlineIds }, [onlineIds])
  useEffect(() => { conversationsRef.current = conversations }, [conversations])
  useEffect(() => { selectedIdRef.current = selectedId }, [selectedId])
  useEffect(() => { activeViewRef.current = activeView }, [activeView])
  useEffect(() => { prefsRef.current = prefs }, [prefs])
  useEffect(() => { blockedNamesRef.current = blockedNames }, [blockedNames])
  useEffect(() => { isMobileRef.current = isMobile }, [isMobile])
  useEffect(() => { mobileChatOpenRef.current = mobileChatOpen }, [mobileChatOpen])

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unread || 0), 0),
    [conversations],
  )

  const dismissToast = useCallback((id) => {
    clearTimeout(toastTimersRef.current.get(id))
    toastTimersRef.current.delete(id)
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = useCallback((toast) => {
    const id = toast.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [{ ...toast, id }, ...prev.filter((t) => t.conversationId !== toast.conversationId)].slice(0, 3))
    clearTimeout(toastTimersRef.current.get(id))
    const timer = setTimeout(() => dismissToast(id), 4500)
    toastTimersRef.current.set(id, timer)
  }, [dismissToast])

  // Apply an online/offline flag instantaneously to onlineIds, contacts, and conversations
  const applyPresenceUpdate = useCallback((targetUserId, isOnline) => {
    if (!targetUserId) return
    setOnlineIds((prev) => {
      if (prev.has(targetUserId) === isOnline) return prev
      const next = new Set(prev)
      if (isOnline) next.add(targetUserId)
      else next.delete(targetUserId)
      return next
    })
    setContacts((prev) =>
      prev.map((c) =>
        c.id === targetUserId ? { ...c, online: isOnline, status: isOnline ? 'Online' : 'Offline' } : c,
      ),
    )
    setConversations((prev) => {
      const meId = userRef.current?.id
      return prev.map((conv) => {
        if (conv.type === 'DIRECT' && conv.otherUserId === targetUserId) {
          return { ...conv, online: isOnline, subtitle: isOnline ? 'Online' : 'Offline' }
        }
        if (conv.type === 'GROUP' && (conv.memberIds || []).includes(targetUserId)) {
          const nextOnline = isOnline
            ? true
            : (conv.memberIds || []).some(
                (id) => id !== meId && id !== targetUserId && onlineIdsRef.current.has(id),
              )
          return { ...conv, online: nextOnline }
        }
        return conv
      })
    })
  }, [])

  const markUserOnlineInstant = useCallback((targetUserId) => {
    applyPresenceUpdate(targetUserId, true)
  }, [applyPresenceUpdate])

  const emitReadReceipt = useCallback((convId, messageId) => {
    if (!convId || !messageId || !prefsRef.current.readReceipts) return
    if (stompRef.current?.connected) {
      stompRef.current.publish({
        destination: `/app/conversations/${convId}/read`,
        body: JSON.stringify({ messageId }),
      })
    }
  }, [])

  const setTypingState = useCallback((convId, senderUserId, senderEmail, isTyping) => {
    const contact = contactsRef.current.find((c) => c.id === senderUserId)
    const displayName = contact?.name || (senderEmail ? senderEmail.split('@')[0] : 'Someone')
    const shortName = displayName.charAt(0).toUpperCase() + displayName.slice(1)
    const timerKey = `${convId}:${senderUserId}`

    clearTimeout(typingTimersRef.current.get(timerKey))
    typingTimersRef.current.delete(timerKey)

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== convId) return c
        const current = c.typingUsers || []
        const next = isTyping
          ? current.includes(shortName)
            ? current
            : [...current, shortName]
          : current.filter((n) => n !== shortName)
        return next.length === current.length && next.every((n, i) => n === current[i])
          ? c
          : { ...c, typingUsers: next }
      }),
    )

    if (isTyping) {
      // Auto-clear after 4s so dropped packets never leave "typing..." stuck
      const timer = setTimeout(() => {
        typingTimersRef.current.delete(timerKey)
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? { ...c, typingUsers: (c.typingUsers || []).filter((n) => n !== shortName) }
              : c,
          ),
        )
      }, 4000)
      typingTimersRef.current.set(timerKey, timer)
    }
  }, [])

  const refreshConversations = useCallback(async () => {
    const me = userRef.current
    if (!me) return
    const [usersList, convList, onlineList] = await Promise.all([
      api.listUsers().catch(() => null),
      api.listConversations().catch(() => null),
      api.onlineUsers().catch(() => null),
    ])

    const onlineSet = onlineList ? new Set(onlineList) : onlineIdsRef.current
    if (onlineList) setOnlineIds(onlineSet)

    let mappedContacts = contactsRef.current
    if (usersList) {
      mappedContacts = usersList
        .filter((u) => u.id !== me.id)
        .map((u) => ({
          id: u.id,
          name: u.displayName,
          email: u.email,
          role: u.role,
          avatar: initials(u.displayName),
          grad: '',
          online: onlineSet.has(u.id),
          status: onlineSet.has(u.id) ? 'Online' : 'Offline',
        }))
      setContacts(mappedContacts)
    }

    if (convList) {
      setConversations((prev) => {
        const prevMap = new Map(prev.map((c) => [c.id, c]))
        const merged = convList.map((c) => {
          const fresh = mapConversationFromApi(c, me, mappedContacts, onlineSet)
          const existing = prevMap.get(c.id)
          if (!existing) return fresh
          return {
            ...fresh,
            pinned: existing.pinned,
            mutedUntil: existing.mutedUntil,
            unread: existing.unread,
            typingUsers: existing.typingUsers || [],
            messages: existing.messages || [],
            photoUrl: existing.photoUrl,
            description: existing.description,
            lastMessage: fresh.lastMessage || existing.lastMessage,
            lastMessageTime: fresh.lastMessageTime || existing.lastMessageTime,
            lastMessageAt: Math.max(fresh.lastMessageAt || 0, existing.lastMessageAt || 0),
          }
        })
        return dedupeConversations(merged)
      })
    }
  }, [])

  const selectedConv = useMemo(
    () => conversations.find((c) => c.id === selectedId) || null,
    [conversations, selectedId],
  )
  const activeWallpaper = useMemo(
    () => WALLPAPERS.find((w) => w.id === wallpaperId) || WALLPAPERS[0],
    [wallpaperId],
  )
  const isSelectedBlocked = Boolean(selectedConv && blockedNames.includes(selectedConv.name))

  // Apply Dark / Light + WARG Signature Theme
  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'light', 'warg-theme')
    root.classList.add(theme)
    if (wargTheme) {
      root.classList.add('warg-theme')
      root.style.removeProperty('--accent')
      root.style.removeProperty('--accent-rgb')
      root.style.removeProperty('--accent-ink')
    }
    localStorage.setItem('jawais_theme', theme)
    localStorage.setItem('warg_theme_enabled', String(wargTheme))
  }, [theme, wargTheme])

  // Apply custom Accent color only when WARG signature theme is off
  useEffect(() => {
    if (wargTheme) return
    const accent = ACCENT_THEMES.find((a) => a.id === accentId) || ACCENT_THEMES[0]
    const root = document.documentElement
    root.style.setProperty('--accent', accent.hex)
    root.style.setProperty('--accent-rgb', accent.rgb)
    root.style.setProperty('--accent-ink', accent.ink)
    localStorage.setItem('jawais_accent', accentId)
  }, [accentId, wargTheme])

  useEffect(() => {
    localStorage.setItem('jawais_wp', wallpaperId)
  }, [wallpaperId])

  useEffect(() => {
    localStorage.setItem('warg_drafts', JSON.stringify(drafts))
  }, [drafts])

  const handleDraftChange = useCallback((convId, value) => {
    setDrafts((prev) => {
      if (!value) {
        if (!(convId in prev)) return prev
        const next = { ...prev }
        delete next[convId]
        return next
      }
      return { ...prev, [convId]: value }
    })
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setNewChatOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Load real workspace users, conversations, and Redis online presence
  const loadWorkspace = useCallback(async (me, activeToken) => {
    // Load real workspace users, conversations, call permissions, and Redis online presence
    const [usersList, convList, onlineList, callPerms] = await Promise.all([
      api.listUsers().catch(() => []),
      api.listConversations().catch(() => []),
      api.onlineUsers().catch(() => []),
      api.getCallPermissions().catch(() => null),
    ])

    if (callPerms) {
      setCallPolicy(callPerms.policy || 'ALLOWLIST')
      setAllowedCallerIds(callPerms.allowedCallerIds || [])
      setCanCallUserIds(new Set(callPerms.canCallUserIds || []))
    }

    const onlineSet = new Set(onlineList)
    setOnlineIds(onlineSet)

    const mappedContacts = usersList
      .filter((u) => u.id !== me.id)
      .map((u) => ({
        id: u.id,
        name: u.displayName,
        email: u.email,
        role: u.role,
        avatar: initials(u.displayName),
        grad: '',
        online: onlineSet.has(u.id),
        status: onlineSet.has(u.id) ? 'Online' : 'Offline',
      }))
    setContacts(mappedContacts)

    const dedupedConvs = dedupeConversations(
      convList.map((c) => mapConversationFromApi(c, me, mappedContacts, onlineSet)),
    )

    setConversations(dedupedConvs)
    // On desktop auto-open the first chat like WhatsApp Web; on mobile start at the Chats list like WhatsApp Mobile
    setSelectedId((prev) => prev || (isMobileRef.current ? null : dedupedConvs[0]?.id || null))

    // Keep Redis presence alive & open a single low-latency STOMP WebSocket connection
    api.heartbeat().catch(() => {})
    if (stompRef.current) stompRef.current.deactivate()
    setStompConnected(false)
    const client = createStompClient(activeToken, {
      onConnect: () => {
        setStompConnected(true)
        client.publish({ destination: '/app/presence/heartbeat' })
      },
      onDisconnect: () => {
        setStompConnected(false)
      },
    })
    client.activate()
    stompRef.current = client
  }, [])

  // Restore saved session automatically on page reload (keeps user logged in)
  useEffect(() => {
    const saved = getSavedToken()
    if (!saved) {
      setBooting(false)
      return
    }
    api
      .me()
      .then((me) => {
        const orgSlug = localStorage.getItem('jawais_org_slug') || ''
        const profileOverrides = JSON.parse(localStorage.getItem(`jawais_profile_${me.id}`) || '{}')
        const fullUser = {
          ...me,
          orgSlug,
          orgName: orgSlug,
          avatar: initials(profileOverrides.displayName || me.displayName),
          ...profileOverrides,
        }
        setUser(fullUser)
        setToken(saved)
        return loadWorkspace(fullUser, saved)
      })
      .catch(() => {
        saveToken(null)
      })
      .finally(() => setBooting(false))
  }, [loadWorkspace])

  // Low-overhead WebSocket presence keepalive + instant mobile lock / pagehide offline signal
  useEffect(() => {
    if (!user) return
    let active = true
    const isTouchDevice =
      typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches

    const syncPresenceRest = async () => {
      try {
        await api.heartbeat()
        const onlineList = await api.onlineUsers()
        if (!active) return
        const onlineSet = new Set(onlineList)
        setOnlineIds(onlineSet)
        setContacts((prev) =>
          prev.map((c) => ({
            ...c,
            online: onlineSet.has(c.id),
            status: onlineSet.has(c.id) ? 'Online' : 'Offline',
          })),
        )
        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.type === 'DIRECT' && conv.otherUserId) {
              const online = onlineSet.has(conv.otherUserId)
              return { ...conv, online, subtitle: online ? 'Online' : 'Offline' }
            }
            const otherOnline = (conv.memberIds || []).some((id) => id !== user.id && onlineSet.has(id))
            return { ...conv, online: otherOnline }
          }),
        )
      } catch {
        // Ignore transient network hiccup
      }
    }

    // Over WebSocket: zero-HTTP keepalive every 8s keeps 15s Redis TTL warm
    const keepalive = setInterval(() => {
      if (stompRef.current?.connected) {
        stompRef.current.publish({ destination: '/app/presence/heartbeat' })
      } else if (document.visibilityState === 'visible') {
        syncPresenceRest()
      }
    }, 8000)

    const markThisDeviceOffline = () => {
      if (stompRef.current?.connected) {
        try {
          stompRef.current.publish({ destination: '/app/presence/offline' })
        } catch {
          // Socket may already be closing
        }
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(mobileHideTimerRef.current)
        mobileHideTimerRef.current = null
        // Wake back up immediately on phone unlock / returning to tab
        if (stompRef.current && !stompRef.current.active) {
          stompRef.current.activate()
        } else if (stompRef.current?.connected) {
          stompRef.current.publish({ destination: '/app/presence/heartbeat' })
        }
        refreshConversations()
        const curConv = conversationsRef.current.find((c) => c.id === selectedIdRef.current)
        const latestIncoming = curConv ? [...(curConv.messages || [])].reverse().find((m) => m.senderId !== 'me') : null
        const viewingChat = activeViewRef.current === 'chats' && (!isMobileRef.current || mobileChatOpenRef.current)
        if (latestIncoming && viewingChat) {
          emitReadReceipt(curConv.id, latestIncoming.id)
        }
      } else if (isTouchDevice) {
        // Brief 1.5s grace avoids tearing down WS on quick notification shade pulls / unlock transitions
        clearTimeout(mobileHideTimerRef.current)
        mobileHideTimerRef.current = setTimeout(() => {
          if (document.visibilityState === 'hidden') {
            markThisDeviceOffline()
            stompRef.current?.deactivate()
          }
        }, 1500)
      }
    }

    const onPageHide = () => {
      markThisDeviceOffline()
    }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('beforeunload', onPageHide)

    return () => {
      active = false
      clearInterval(keepalive)
      clearTimeout(mobileHideTimerRef.current)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('beforeunload', onPageHide)
    }
  }, [user, refreshConversations, emitReadReceipt])

  // Load real message history from Postgres + emit read receipt when opening a chat
  useEffect(() => {
    if (!user || !selectedId) return
    let cancelled = false

    api
      .getMessages(selectedId, null, 50)
      .then((page) => {
        if (cancelled) return
        const ordered = [...(page.messages || [])].reverse().map((m) => mapMessageFromApi(m, user.id))
        const latest = ordered[ordered.length - 1]
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id !== selectedId) return c
            // Preserve any optimistic bubbles that haven't finished reconciling yet
            const pendingOptimistic = (c.messages || []).filter((m) => m.status === 'sending')
            const merged = [...ordered]
            for (const opt of pendingOptimistic) {
              if (!merged.some((m) => m.clientMsgId === opt.clientMsgId)) merged.push(opt)
            }
            return {
              ...c,
              messages: merged,
              ...(latest
                ? {
                    lastMessage: latest.content,
                    lastMessageIsMe: latest.senderId === 'me',
                    lastMessageTime: latest.time,
                  }
                : {}),
            }
          }),
        )
        const latestIncoming = [...ordered].reverse().find((m) => m.senderId !== 'me')
        const viewingChat =
          activeViewRef.current === 'chats' && (!isMobileRef.current || mobileChatOpenRef.current)
        if (latestIncoming && document.visibilityState === 'visible' && viewingChat) {
          emitReadReceipt(selectedId, latestIncoming.id)
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [user, selectedId, token, emitReadReceipt])

  // Single persistent pair of STOMP subscriptions:
  //   1. /topic/users/{me}/events      — messages, typing, read receipts, new chats across ALL conversations
  //   2. /topic/orgs/{orgId}/presence  — instant online/offline flips for every member
  useEffect(() => {
    if (!user || !stompConnected || !stompRef.current?.connected) return
    const client = stompRef.current

    userSubRef.current?.unsubscribe()
    presenceSubRef.current?.unsubscribe()

    // One-time sync right on connect/reconnect catches any missed events during sleep
    refreshConversations()
    // Flush any queued typing event that arrived while mobile WebSocket was reconnecting
    if (pendingTypingRef.current && Date.now() - pendingTypingRef.current.at < 4000) {
      const pending = pendingTypingRef.current
      pendingTypingRef.current = null
      client.publish({
        destination: `/app/conversations/${pending.convId}/typing`,
        body: JSON.stringify({ typing: pending.typing }),
      })
    }
    const curConvOnConnect = conversationsRef.current.find((c) => c.id === selectedIdRef.current)
    const latestOnConnect = curConvOnConnect
      ? [...(curConvOnConnect.messages || [])].reverse().find((m) => m.senderId !== 'me')
      : null
    const viewingOnConnect =
      activeViewRef.current === 'chats' && (!isMobileRef.current || mobileChatOpenRef.current)
    if (latestOnConnect && document.visibilityState === 'visible' && viewingOnConnect) {
      emitReadReceipt(curConvOnConnect.id, latestOnConnect.id)
    }

    userSubRef.current = client.subscribe(`/topic/users/${user.id}/events`, (frame) => {
      try {
        const envelope = JSON.parse(frame.body)
        const { type, conversationId, data } = envelope
        if (!type || !data) return

        if (type === 'MESSAGE') {
          const isFromMe = data.senderId === user.id
          const mapped = mapMessageFromApi(data, user.id, 'delivered')
          const eventMs = data.createdAt ? new Date(data.createdAt).getTime() : Date.now()
          const isViewingThisChat =
            conversationId === selectedIdRef.current &&
            activeViewRef.current === 'chats' &&
            (!isMobileRef.current || mobileChatOpenRef.current) &&
            document.visibilityState === 'visible'

          const targetExists = conversationsRef.current.some((c) => c.id === conversationId)
          if (!targetExists) {
            // Brand-new chat arrived milliseconds before CONVERSATION_CREATED — sync immediately
            refreshConversations()
          }

          if (!isFromMe) {
            markUserOnlineInstant(data.senderId)
            setTypingState(conversationId, data.senderId, '', false)
          }

          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== conversationId) return c
              let nextMessages = c.messages || []
              const alreadyExists = nextMessages.some((m) => m.id === mapped.id)
              if (!alreadyExists) {
                const optIdx = data.clientMsgId
                  ? nextMessages.findIndex((m) => m.clientMsgId === data.clientMsgId)
                  : -1
                if (optIdx >= 0) {
                  nextMessages = nextMessages.map((m, i) =>
                    i === optIdx
                      ? {
                          ...mapped,
                          localUrl: m.localUrl || mapped.localUrl,
                          status: m.status === 'read' ? 'read' : 'delivered',
                        }
                      : m,
                  )
                } else {
                  nextMessages = [...nextMessages, mapped]
                }
              }
              return {
                ...c,
                messages: nextMessages,
                unread: isFromMe || isViewingThisChat ? 0 : (c.unread || 0) + 1,
                lastMessage: mapped.content,
                lastMessageIsMe: isFromMe,
                lastMessageStatus: isFromMe ? 'delivered' : c.lastMessageStatus,
                lastMessageTime: mapped.time,
                lastMessageAt: eventMs,
              }
            }),
          )

              if (!isFromMe) {
                if (isViewingThisChat) {
                  emitReadReceipt(conversationId, mapped.id)
                  if (prefsRef.current.sounds) playReceive(true)
                } else {
                  const targetConv = conversationsRef.current.find((c) => c.id === conversationId)
                  const muted = isConvMuted(targetConv)
                  const blocked = targetConv && blockedNamesRef.current.includes(targetConv.name)
                  if (!muted && !blocked) {
                    if (prefsRef.current.sounds) playReceive(false)
                    if (prefsRef.current.desktopAlerts) {
                      const previewText = mapped.msgType === 'IMAGE' ? 'Photo' : mapped.msgType === 'AUDIO' ? 'Voice message' : mapped.content
                      pushToast({
                        conversationId,
                        title: targetConv?.name || data.senderName || 'New message',
                        avatar: targetConv?.avatar || initials(data.senderName),
                        preview: prefsRef.current.showPreview ? previewText : 'New message',
                        time: mapped.time,
                      })
                    }
                  }
                }
              }
          return
        }

        if (type === 'CALL') {
          handleIncomingCallSignal(conversationId, data)
          return
        }

        if (type === 'CALL_PERMISSION') {
          if (data.ownerId) {
            setCanCallUserIds((prev) => {
              const next = new Set(prev)
              if (data.canCall) next.add(data.ownerId)
              else next.delete(data.ownerId)
              return next
            })
            if (data.granted && data.ownerName) {
              pushToast({
                conversationId: null,
                title: 'Call permission granted',
                avatar: initials(data.ownerName),
                preview: `${data.ownerName} allowed you to call them.`,
                time: formatTime(),
              })
            }
          }
          return
        }

        if (type === 'CALL_PERMISSION_REQUEST') {
          if (data.requesterId) {
            if (prefsRef.current.sounds) playReceive(false)
            setCallPermRequests((prev) => [
              { requesterId: data.requesterId, requesterName: data.requesterName || 'Member' },
              ...prev.filter((r) => r.requesterId !== data.requesterId),
            ].slice(0, 3))
          }
          return
        }

        if (type === 'TYPING') {
          if (data.userId === user.id) return
          if (data.typing) markUserOnlineInstant(data.userId)
          setTypingState(conversationId, data.userId, data.email, Boolean(data.typing))
          return
        }

        if (type === 'READ') {
          if (data.userId === user.id) return
          markUserOnlineInstant(data.userId)
          setConversations((prev) =>
            prev.map((c) =>
              c.id === conversationId
                ? {
                    ...c,
                    lastMessageStatus: c.lastMessageIsMe ? 'read' : c.lastMessageStatus,
                    messages: (c.messages || []).map((m) =>
                      m.senderId === 'me' && m.status !== 'sending' ? { ...m, status: 'read' } : m,
                    ),
                  }
                : c,
            ),
          )
          return
        }

        if (type === 'CONVERSATION_CREATED') {
          const fresh = mapConversationFromApi(data, user, contactsRef.current, onlineIdsRef.current)
          setConversations((prev) => dedupeConversations([fresh, ...prev]))
        }
      } catch {
        // Ignore malformed frame
      }
    })

    if (user.organizationId) {
      presenceSubRef.current = client.subscribe(`/topic/orgs/${user.organizationId}/presence`, (frame) => {
        try {
          const evt = JSON.parse(frame.body)
          if (evt?.userId) {
            applyPresenceUpdate(evt.userId, Boolean(evt.online))
          }
        } catch {
          // Ignore malformed frame
        }
      })
    }

    return () => {
      userSubRef.current?.unsubscribe()
      presenceSubRef.current?.unsubscribe()
    }
  }, [user, stompConnected, refreshConversations, emitReadReceipt, markUserOnlineInstant, applyPresenceUpdate, setTypingState, pushToast, handleIncomingCallSignal])

  useEffect(() => {
    return () => {
      typingTimersRef.current.forEach((t) => clearTimeout(t))
      toastTimersRef.current.forEach((t) => clearTimeout(t))
      stompRef.current?.deactivate()
    }
  }, [])

  async function handleAuthenticated(backendUser, orgSlug, accessToken) {
    const profileOverrides = JSON.parse(localStorage.getItem(`jawais_profile_${backendUser.id}`) || '{}')
    const fullUser = {
      ...backendUser,
      orgSlug,
      orgName: orgSlug,
      avatar: initials(profileOverrides.displayName || backendUser.displayName),
      ...profileOverrides,
    }
    setUser(fullUser)
    setToken(accessToken)
    await loadWorkspace(fullUser, accessToken)
  }

  function handleLogout() {
    teardownCallMedia()
    setCall(null)
    if (stompRef.current?.connected) {
      try {
        stompRef.current.publish({ destination: '/app/presence/offline' })
      } catch {
        // Ignore
      }
    }
    api.offlineBeacon()
    stompRef.current?.deactivate()
    stompRef.current = null
    setStompConnected(false)
    saveToken(null)
    setUser(null)
    setToken(null)
    setConversations([])
    setContacts([])
    setToasts([])
    setCallPermRequests([])
    setAllowedCallerIds([])
    setCanCallUserIds(new Set())
    setSelectedId(null)
    setActiveView('chats')
  }

  function handleUpdateProfile(patch) {
    setUser((prev) => {
      if (!prev) return prev
      const next = { ...prev, ...patch }
      localStorage.setItem(
        `jawais_profile_${prev.id}`,
        JSON.stringify({
          displayName: next.displayName,
          avatar: next.avatar,
          bio: next.bio,
          statusText: next.statusText,
          photoUrl: next.photoUrl,
        }),
      )
      return next
    })
  }

  function handleTyping(convId, isTyping) {
    if (!convId) return
    if (stompRef.current?.connected) {
      pendingTypingRef.current = null
      stompRef.current.publish({
        destination: `/app/conversations/${convId}/typing`,
        body: JSON.stringify({ typing: Boolean(isTyping) }),
      })
      return
    }
    // Never drop typing on mobile while WS reconnects: queue for flush + fire REST fallback immediately
    pendingTypingRef.current = { convId, typing: Boolean(isTyping), at: Date.now() }
    if (stompRef.current && !stompRef.current.active) {
      stompRef.current.activate()
    }
    api.sendTyping(convId, Boolean(isTyping)).catch(() => {})
  }

  async function handleSendMessage(content) {
    if (!selectedConv || !user) return
    const convId = selectedConv.id
    const trimmed = content.trim()
    if (!trimmed) return
    handleDraftChange(convId, '')

    // 0ms optimistic render — bubble appears instantly before the network round-trip completes
    const clientMsgId = `tmp-${crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`
    const nowMs = Date.now()
    const nowTime = formatTime(new Date(nowMs).toISOString())
    const optimisticMsg = {
      id: clientMsgId,
      clientMsgId,
      senderId: 'me',
      senderName: user.displayName,
      avatar: user.avatar || initials(user.displayName),
      content: trimmed,
      time: nowTime,
      date: 'Today',
      status: 'sending',
      reactions: {},
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              unread: 0,
              messages: [...(c.messages || []), optimisticMsg],
              lastMessage: trimmed,
              lastMessageIsMe: true,
              lastMessageStatus: 'sending',
              lastMessageTime: nowTime,
              lastMessageAt: nowMs,
            }
          : c,
      ),
    )

    if (prefsRef.current.sounds) playSend()

    // Primary path: send over already-open STOMP WebSocket (zero HTTP preflight / handshake)
    if (stompRef.current?.connected) {
      stompRef.current.publish({
        destination: `/app/conversations/${convId}/send`,
        body: JSON.stringify({ content: trimmed, clientMsgId }),
      })
      return
    }

    // Fallback when WS is momentarily reconnecting
    try {
      const saved = await api.sendMessage(convId, trimmed, clientMsgId)
      const mapped = mapMessageFromApi({ ...saved, clientMsgId }, user.id, 'delivered')
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c
          if (c.messages.some((m) => m.id === mapped.id)) {
            return { ...c, messages: c.messages.filter((m) => m.clientMsgId !== clientMsgId) }
          }
          const idx = c.messages.findIndex((m) => m.clientMsgId === clientMsgId)
          const nextMessages =
            idx >= 0
              ? c.messages.map((m, i) => (i === idx ? mapped : m))
              : [...c.messages, mapped]
          return {
            ...c,
            unread: 0,
            messages: nextMessages,
            lastMessageStatus: 'delivered',
          }
        }),
      )
    } catch {
      // Remove optimistic bubble only if delivery truly failed
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, messages: (c.messages || []).filter((m) => m.clientMsgId !== clientMsgId) }
            : c,
        ),
      )
    }
  }

  function handleSendGif(gif) {
    handleSendMessage(gif.url || gif.title)
  }

  async function sendMediaAttachment(type, file, label, durationMs = null, previewUrl = null) {
    if (!selectedConv || !user || !file) return
    const convId = selectedConv.id
    const clientMsgId = `tmp-${crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`
    const localUrl = previewUrl || URL.createObjectURL(file)
    const nowMs = Date.now()
    const nowTime = formatTime(new Date(nowMs).toISOString())
    const kind = type === 'IMAGE' ? 'image' : 'voice'

    const optimisticMsg = {
      id: clientMsgId,
      clientMsgId,
      senderId: 'me',
      senderName: user.displayName,
      avatar: user.avatar || initials(user.displayName),
      content: label,
      msgType: type,
      kind,
      mediaMime: file.type,
      mediaDurationMs: durationMs,
      localUrl,
      time: nowTime,
      date: 'Today',
      status: 'sending',
      reactions: {},
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              unread: 0,
              messages: [...(c.messages || []), optimisticMsg],
              lastMessage: type === 'IMAGE' ? '📷 Photo' : '🎤 Voice message',
              lastMessageIsMe: true,
              lastMessageStatus: 'sending',
              lastMessageTime: nowTime,
              lastMessageAt: nowMs,
            }
          : c,
      ),
    )

    if (prefsRef.current.sounds) playSend()

    try {
      const saved = await api.sendMedia(convId, { file, type, label, durationMs, clientMsgId })
      if (saved.mediaUrl) primeMediaCache(saved.mediaUrl, localUrl)
      const mapped = mapMessageFromApi({ ...saved, clientMsgId, localUrl }, user.id, 'delivered')
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c
          if (c.messages.some((m) => m.id === mapped.id)) {
            return { ...c, messages: c.messages.filter((m) => m.clientMsgId !== clientMsgId) }
          }
          const idx = c.messages.findIndex((m) => m.clientMsgId === clientMsgId)
          const nextMessages =
            idx >= 0 ? c.messages.map((m, i) => (i === idx ? mapped : m)) : [...c.messages, mapped]
          return { ...c, unread: 0, messages: nextMessages, lastMessageStatus: 'delivered' }
        }),
      )
    } catch (err) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, messages: (c.messages || []).filter((m) => m.clientMsgId !== clientMsgId) }
            : c,
        ),
      )
      pushToast({
        conversationId: convId,
        title: 'Upload failed',
        avatar: '!',
        preview: err?.message || `Could not send ${type === 'IMAGE' ? 'photo' : 'voice note'}. Try again.`,
        time: formatTime(),
      })
    }
  }

  function handleSendVoice(file, durationMs) {
    if (file instanceof File) {
      sendMediaAttachment('AUDIO', file, '🎤 Voice message', durationMs)
    }
  }

  function handleSendImage(file, previewUrl, caption = '📷 Photo') {
    if (file instanceof File) {
      sendMediaAttachment('IMAGE', file, caption || '📷 Photo', null, previewUrl)
    }
  }

  function handleToggleReaction(msgId, emoji) {
    if (!selectedConv) return
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== selectedConv.id) return c
        return {
          ...c,
          messages: c.messages.map((m) => {
            if (m.id !== msgId) return m
            const next = { ...(m.reactions || {}) }
            next[emoji] = (next[emoji] || 0) + 1
            return { ...m, reactions: next }
          }),
        }
      }),
    )
  }

  function handleToggleStar(msgId) {
    if (!selectedConv) return
    setConversations((prev) =>
      prev.map((c) =>
        c.id === selectedConv.id
          ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, starred: !m.starred } : m)) }
          : c,
      ),
    )
  }

  function handleDeleteMessage(msgId, scope) {
    if (!selectedConv) return
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== selectedConv.id) return c
        if (scope === 'everyone') {
          return {
            ...c,
            messages: c.messages.map((m) =>
              m.id === msgId ? { ...m, deletedForEveryone: true, content: '', reactions: {} } : m,
            ),
          }
        }
        return { ...c, messages: c.messages.filter((m) => m.id !== msgId) }
      }),
    )
  }

  function handleClearChat() {
    if (!selectedConv) return
    setConversations((prev) => prev.map((c) => (c.id === selectedConv.id ? { ...c, messages: [] } : c)))
  }

  function handleDeleteChat() {
    if (!selectedConv) return
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== selectedConv.id)
      setSelectedId(isMobileRef.current ? null : next[0]?.id || null)
      return next
    })
    setMobileChatOpen(false)
    setInfoOpen(false)
  }

  function handleToggleBlock() {
    if (!selectedConv) return
    setBlockedNames((prev) =>
      prev.includes(selectedConv.name)
        ? prev.filter((n) => n !== selectedConv.name)
        : [...prev, selectedConv.name],
    )
  }

  function handleTogglePin() {
    if (!selectedConv) return
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConv.id ? { ...c, pinned: !c.pinned } : c)),
    )
  }

  function handleSetMute(duration) {
    if (!selectedConv) return
    let mutedUntil = null
    if (duration === '1h') mutedUntil = Date.now() + 60 * 60 * 1000
    else if (duration === '8h') mutedUntil = Date.now() + 8 * 60 * 60 * 1000
    else if (duration === 'always') mutedUntil = 'always'
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConv.id ? { ...c, mutedUntil } : c)),
    )
  }

  function handleUpdateGroupPhoto(photoUrl) {
    if (!selectedConv) return
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConv.id ? { ...c, photoUrl } : c)),
    )
  }

  function handleSelectConversation(id) {
    setSelectedId(id)
    setInfoOpen(false)
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c)))
    setActiveView('chats')
    if (isMobileRef.current) {
      setMobileChatOpen(true)
    }
  }

  function handleNavSelect(view) {
    setActiveView(view)
    setInfoOpen(false)
    if (isMobileRef.current) {
      setMobileChatOpen(false)
    }
  }

  async function handleStartChatWithContact(contact) {
    const existing = conversations.find(
      (c) => c.type === 'DIRECT' && (c.otherUserId === contact.id || c.name === contact.name),
    )
    if (existing) {
      handleSelectConversation(existing.id)
      return
    }
    try {
      const created = await api.createConversation({
        type: 'DIRECT',
        memberIds: [contact.id],
      })
      const conv = {
        id: created.id,
        type: 'DIRECT',
        name: contact.name,
        otherUserId: contact.id,
        memberIds: [user.id, contact.id],
        avatar: contact.avatar,
        grad: '',
        pinned: false,
        unread: 0,
        online: onlineIds.has(contact.id),
        subtitle: onlineIds.has(contact.id) ? 'Online' : 'Offline',
        typingUsers: [],
        members: [
          { id: 'me', name: user.displayName, role: user.role, avatar: user.avatar, online: true },
          contact,
        ],
        messages: [],
        lastMessage: '',
        lastMessageIsMe: false,
        lastMessageStatus: 'delivered',
        lastMessageTime: '',
        lastMessageAt: Date.now(),
      }
      setConversations((prev) => dedupeConversations([conv, ...prev]))
      setSelectedId(conv.id)
      setInfoOpen(false)
      setActiveView('chats')
      if (isMobileRef.current) setMobileChatOpen(true)
    } catch {
      // Ignore
    }
  }

  async function handleCreateGroup({ name, description, photoUrl, members }) {
    const formattedName = name ? name.charAt(0).toUpperCase() + name.slice(1) : name
    try {
      const created = await api.createConversation({
        type: 'GROUP',
        name: formattedName,
        memberIds: members.map((m) => m.id),
      })
      const conv = {
        id: created.id,
        type: 'GROUP',
        name: formattedName,
        description,
        photoUrl,
        avatar: initials(formattedName),
        grad: '',
        pinned: false,
        unread: 0,
        online: members.some((m) => onlineIds.has(m.id)),
        subtitle: `${members.length + 1} members`,
        typingUsers: [],
        members: [
          { id: 'me', name: user.displayName, role: 'ADMIN', avatar: user.avatar, online: true },
          ...members,
        ],
        messages: [],
        lastMessage: '',
        lastMessageIsMe: false,
        lastMessageStatus: 'delivered',
        lastMessageTime: '',
        lastMessageAt: Date.now(),
      }
      setConversations((prev) => dedupeConversations([conv, ...prev]))
      setSelectedId(conv.id)
      setInfoOpen(false)
      setActiveView('chats')
      if (isMobileRef.current) setMobileChatOpen(true)
    } catch {
      // Ignore
    }
  }

  // Loading splash while restoring saved JWT session
  if (booting) {
    return (
      <div
        className="flex h-[100dvh] w-screen items-center justify-center"
        style={{ background: '#090a0d', color: '#c9a96e' }}
      >
        <div
          className="flex h-12 w-12 items-center justify-center rounded-2xl border text-xl font-bold animate-pulse"
          style={{ borderColor: 'rgba(201,169,110,0.5)', fontFamily: "'Cinzel', Georgia, serif" }}
        >
          W
        </div>
      </div>
    )
  }

  // Strict first-time full-page registration / sign-in gate (no app chrome behind it)
  if (!user) {
    return <AuthPage onAuthenticated={handleAuthenticated} />
  }

  const showMobileChatPane =
    isMobile && (activeView === 'chats' || activeView === 'channels') && mobileChatOpen && Boolean(selectedConv)

  return (
    <div
      className="flex h-[100dvh] w-screen overflow-hidden"
      style={{ background: 'var(--bg-app)', color: 'var(--text-primary)' }}
    >
      {/* Desktop Left Rail — hidden on phones (bottom tab bar renders instead) */}
      {!isMobile && (
        <NavRail
          activeView={activeView}
          onSelect={handleNavSelect}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          user={user}
          isLive={true}
          isMobile={false}
          totalUnread={totalUnread}
        />
      )}

      {(activeView === 'chats' || activeView === 'channels') && (
        <>
          {/* On phone, show EITHER full-screen chat list OR full-screen chat canvas (WhatsApp Mobile pattern) */}
          {(!isMobile || !showMobileChatPane) && (
            <ConversationList
              conversations={conversations}
              drafts={drafts}
              selectedId={selectedId}
              onSelect={handleSelectConversation}
              search={search}
              onSearch={setSearch}
              tab={tab}
              onTab={setTab}
              onNewChat={() => setNewChatOpen(true)}
              mode={activeView}
              isLive={true}
              isMobile={isMobile}
              user={user}
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              onOpenProfile={() => handleNavSelect('profile')}
              onOpenAuth={() => {}}
            />
          )}
          {(!isMobile || showMobileChatPane) &&
            (infoOpen && selectedConv ? (
              <InfoDrawer
                conversation={selectedConv}
                onClose={() => setInfoOpen(false)}
                onTogglePin={handleTogglePin}
                onSetMute={handleSetMute}
                onUpdateGroupPhoto={handleUpdateGroupPhoto}
                wallpaperId={wallpaperId}
                onSelectWallpaper={(id) => {
                  setCustomWallpaperUrl(null)
                  setWallpaperId(id)
                }}
                onClearChat={handleClearChat}
                onDeleteChat={handleDeleteChat}
                onExitGroup={handleDeleteChat}
                isBlocked={isSelectedBlocked}
                onToggleBlock={handleToggleBlock}
                allowCallFromPeer={Boolean(selectedConv.otherUserId && allowedCallerIds.includes(selectedConv.otherUserId))}
                callPolicy={callPolicy}
                onToggleCallPermission={handleToggleCallPermission}
              />
            ) : (
              <ChatCanvas
                conversation={selectedConv}
                draftValue={selectedConv ? drafts[selectedConv.id] || '' : ''}
                onDraftChange={(val) => selectedConv && handleDraftChange(selectedConv.id, val)}
                wallpaper={activeWallpaper}
                wallpaperBlur={wallpaperBlur}
                wallpaperDim={wallpaperDim}
                customWallpaperUrl={customWallpaperUrl}
                bubbleStyle={bubbleStyle}
                density={density}
                showTyping={prefs.typingIndicator}
                showReadReceipts={prefs.readReceipts}
                userRole={user.role}
                isBlocked={isSelectedBlocked}
                onUnblock={handleToggleBlock}
                onSendMessage={handleSendMessage}
                onTyping={handleTyping}
                onSendGif={handleSendGif}
                onSendVoice={handleSendVoice}
                onSendImage={handleSendImage}
                onStartCall={handleStartCall}
                canCallPeer={Boolean(
                  selectedConv?.type !== 'DIRECT' ||
                    (selectedConv?.otherUserId && canCallUserIds.has(selectedConv.otherUserId)),
                )}
                soundsEnabled={prefs.sounds}
                onToggleReaction={handleToggleReaction}
                onToggleStar={handleToggleStar}
                onDeleteMessage={handleDeleteMessage}
                onToggleInfo={() => setInfoOpen(true)}
                onTogglePin={handleTogglePin}
                onSetMute={handleSetMute}
                onClearChat={handleClearChat}
                onDeleteChat={handleDeleteChat}
                onExitGroup={handleDeleteChat}
                onToggleBlock={handleToggleBlock}
                onOpenWallpaperSettings={() => handleNavSelect('settings')}
                isMobile={isMobile}
                onBack={() => {
                  setMobileChatOpen(false)
                  setInfoOpen(false)
                }}
              />
            ))}
        </>
      )}

      {/* WhatsApp-style Bottom Navigation Bar on phones (hidden while inside a chat thread) */}
      {isMobile && !showMobileChatPane && (
        <NavRail
          activeView={activeView}
          onSelect={handleNavSelect}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          user={user}
          isLive={true}
          isMobile={true}
          totalUnread={totalUnread}
        />
      )}

      {activeView === 'contacts' && (
        <ContactsView contacts={contacts} onStartChat={handleStartChatWithContact} />
      )}
      {activeView === 'starred' && <StarredView conversations={conversations} />}
      {activeView === 'admin' && user.role === 'ADMIN' && (
        <AdminView
          user={user}
          contacts={contacts}
          conversations={conversations}
          onRefresh={() => loadWorkspace(user, token)}
        />
      )}
      {activeView === 'profile' && (
        <ProfileView user={user} onUpdateProfile={handleUpdateProfile} onLogout={handleLogout} />
      )}
      {activeView === 'settings' && (
        <SettingsView
          user={user}
          theme={theme}
          onSetTheme={setTheme}
          wargTheme={wargTheme}
          onSetWargTheme={setWargTheme}
          accentId={accentId}
          onSetAccent={setAccentId}
          wallpaperId={wallpaperId}
          onSetWallpaper={(id) => {
            setCustomWallpaperUrl(null)
            setWallpaperId(id)
          }}
          customWallpaperUrl={customWallpaperUrl}
          onUploadWallpaper={setCustomWallpaperUrl}
          wallpaperBlur={wallpaperBlur}
          onSetBlur={setWallpaperBlur}
          wallpaperDim={wallpaperDim}
          onSetDim={setWallpaperDim}
          bubbleStyle={bubbleStyle}
          onSetBubbleStyle={setBubbleStyle}
          density={density}
          onSetDensity={setDensity}
          prefs={prefs}
          onUpdatePrefs={(patch) => setPrefs((p) => ({ ...p, ...patch }))}
          blockedNames={blockedNames}
          onUnblockName={(name) => setBlockedNames((prev) => prev.filter((n) => n !== name))}
          onOpenProfile={() => setActiveView('profile')}
          onLogout={handleLogout}
          contacts={contacts}
          callPolicy={callPolicy}
          allowedCallerIds={allowedCallerIds}
          onChangeCallPolicy={handleChangeCallPolicy}
          onToggleCallPermission={handleToggleCallPermission}
        />
      )}

      <AnimatePresence>
        {newChatOpen && (
          <NewChatModal
            contacts={contacts}
            onClose={() => setNewChatOpen(false)}
            onStartDm={handleStartChatWithContact}
            onCreateGroup={handleCreateGroup}
          />
        )}
      </AnimatePresence>

      {/* Luxury Audio & Video Call Overlay */}
      <CallOverlay
        call={call}
        localStream={localStream}
        remoteStream={remoteStream}
        remoteFilter={remoteVideoFilter}
        micMuted={micMuted}
        camOff={camOff}
        onAccept={handleAcceptCall}
        onDecline={handleDeclineCall}
        onHangup={handleHangupCall}
        onToggleMic={handleToggleMic}
        onToggleCam={handleToggleCam}
        onSwitchCamera={handleSwitchCamera}
        onRequestCallPermission={handleRequestCallPermission}
        onChangeFilter={handleChangeCallFilter}
      />

      {/* Live Call Permission Request Prompts (Allow / Ignore) */}
      <div className="pointer-events-none fixed left-3 right-3 sm:left-auto sm:right-3 bottom-20 sm:bottom-4 z-[70] flex sm:w-[320px] flex-col gap-2">
        <AnimatePresence>
          {callPermRequests.map((req) => (
            <motion.div
              key={req.requesterId}
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              className="pointer-events-auto rounded-2xl border p-3.5 shadow-2xl backdrop-blur-2xl"
              style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
            >
              <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                Call permission request
              </p>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                <strong>{req.requesterName}</strong> wants permission to voice &amp; video call you.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleCallPermission(req.requesterId, true)}
                  className="flex-1 rounded-xl py-2 text-xs font-bold cursor-pointer"
                  style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
                >
                  Allow
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCallPermRequests((prev) => prev.filter((r) => r.requesterId !== req.requesterId))
                  }
                  className="flex-1 rounded-xl py-2 text-xs font-semibold cursor-pointer"
                  style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
                >
                  Ignore
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Live floating toast popups for incoming messages in non-active chats */}
      <div className="pointer-events-none fixed right-3 top-3 z-[60] flex w-[300px] max-w-[calc(100vw-24px)] flex-col gap-2">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
              onClick={() => {
                if (toast.conversationId) handleSelectConversation(toast.conversationId)
                dismissToast(toast.id)
              }}
              className="pointer-events-auto flex items-start gap-2.5 rounded-2xl border p-3 shadow-2xl backdrop-blur-2xl cursor-pointer transition-transform hover:scale-[1.01]"
              style={{
                background: 'var(--bg-pane)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                style={{ background: 'rgb(var(--accent-rgb) / 0.16)', color: 'var(--accent)' }}
              >
                {toast.avatar}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    {toast.title}
                  </span>
                  <span className="shrink-0 font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {toast.time}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {toast.preview}
                </p>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={(e) => {
                  e.stopPropagation()
                  dismissToast(toast.id)
                }}
                className="shrink-0 rounded-md p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}

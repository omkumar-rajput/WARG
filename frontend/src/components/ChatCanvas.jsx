import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send,
  Smile,
  Paperclip,
  Mic,
  Play,
  Pause,
  Info,
  Reply,
  Star,
  Trash2,
  X,
  Phone,
  Video,
  Sparkles,
  Image as ImageIcon,
  Ban,
  MoreVertical,
  Search,
  Pin,
  BellOff,
  Bell,
  Eraser,
  Download,
  LogOut,
  Lock,
  ArrowLeft,
} from 'lucide-react'
import { QUICK_EMOJIS } from '../data/mockData'
import EmojiGifPicker from './EmojiGifPicker'
import ReadStatus from './ReadStatus'
import { ImageMessageBubble, VoiceNoteBubble, ImageLightbox } from './MediaBubbles'
import PhotoEditorModal from './PhotoEditorModal'
import { formatDurationMs, pickSupportedAudioMime } from '../lib/mediaUtils'
import { playVoiceStart, playVoiceStop } from '../lib/soundEngine'

function VoiceCard({ duration }) {
  const [playing, setPlaying] = useState(false)
  const bars = [35, 65, 90, 48, 82, 55, 100, 60, 40, 75, 92, 50, 68, 42, 85, 58, 36, 70]

  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => setPlaying(false), 3500)
    return () => clearTimeout(t)
  }, [playing])

  return (
    <div className="flex items-center gap-3 py-1">
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={() => setPlaying((p) => !p)}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full cursor-pointer"
        style={{ background: 'var(--accent)', color: '#fff' }}
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
      </motion.button>
      <div className="flex h-6 items-center gap-[3px]">
        {bars.map((h, i) => (
          <motion.span
            key={i}
            animate={playing ? { scaleY: [0.4, 1.15, 0.55] } : { scaleY: 1 }}
            transition={{ repeat: playing ? Infinity : 0, duration: 0.7, delay: i * 0.04 }}
            className="w-[2.5px] origin-center rounded-full"
            style={{ height: `${h}%`, background: 'var(--accent)', opacity: playing ? 1 : 0.7 }}
          />
        ))}
      </div>
      <span className="font-mono text-[11px] opacity-75">{duration}</span>
    </div>
  )
}

export default function ChatCanvas({
  conversation,
  draftValue = '',
  onDraftChange,
  wallpaper,
  wallpaperBlur,
  wallpaperDim,
  customWallpaperUrl,
  bubbleStyle,
  density,
  showTyping,
  showReadReceipts,
  userRole,
  isBlocked,
  onUnblock,
  onSendMessage,
  onTyping,
  onSendGif,
  onSendVoice,
  onSendImage,
  onStartCall,
  canCallPeer = true,
  soundsEnabled = true,
  onToggleReaction,
  onToggleStar,
  onDeleteMessage,
  onToggleInfo,
  onTogglePin,
  onSetMute,
  onClearChat,
  onDeleteChat,
  onExitGroup,
  onToggleBlock,
  onOpenWallpaperSettings,
  isMobile = false,
  onBack,
}) {
  const draft = draftValue
  const setDraft = (next) => {
    const value = typeof next === 'function' ? next(draftValue) : next
    onDraftChange?.(value)
  }
  const [replyTo, setReplyTo] = useState(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [hoveredMsg, setHoveredMsg] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [muteSubmenu, setMuteSubmenu] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [lightboxImg, setLightboxImg] = useState(null)
  const [pendingPhotoFile, setPendingPhotoFile] = useState(null)

  // Real voice note recording state (MediaRecorder + live AnalyserNode waveform)
  const [recording, setRecording] = useState(false)
  const [recMs, setRecMs] = useState(0)
  const [recBars, setRecBars] = useState(() => Array(20).fill(18))
  const [recError, setRecError] = useState('')
  const recorderRef = useRef(null)
  const recChunksRef = useRef([])
  const recStreamRef = useRef(null)
  const recStartRef = useRef(0)
  const recTimerRef = useRef(null)
  const recCancelRef = useRef(false)
  const recAudioCtxRef = useRef(null)
  const recRafRef = useRef(null)

  const fileRef = useRef(null)
  const endRef = useRef(null)

  function cleanupRecorder() {
    clearInterval(recTimerRef.current)
    recTimerRef.current = null
    if (recRafRef.current) cancelAnimationFrame(recRafRef.current)
    recRafRef.current = null
    recStreamRef.current?.getTracks().forEach((t) => t.stop())
    recStreamRef.current = null
    recAudioCtxRef.current?.close?.().catch(() => {})
    recAudioCtxRef.current = null
    recorderRef.current = null
    setRecording(false)
    setRecMs(0)
  }

  async function startRecording() {
    if (isBlocked || recording) return
    setRecError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      recStreamRef.current = stream
      const mimeType = pickSupportedAudioMime()
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24000 }) : new MediaRecorder(stream)
      recChunksRef.current = []
      recCancelRef.current = false
      recStartRef.current = Date.now()

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recChunksRef.current.push(ev.data)
      }
      recorder.onstop = () => {
        const durationMs = Math.max(400, Date.now() - recStartRef.current)
        const wasCancelled = recCancelRef.current
        const finalMime = recorder.mimeType || mimeType || 'audio/webm'
        const ext = finalMime.includes('mp4') ? 'm4a' : finalMime.includes('ogg') ? 'ogg' : 'webm'
        const blob = new Blob(recChunksRef.current, { type: finalMime })
        cleanupRecorder()
        if (!wasCancelled && blob.size > 200) {
          const file = new File([blob], `voice-${Date.now()}.${ext}`, { type: finalMime.split(';')[0] })
          onSendVoice?.(file, durationMs)
        }
      }

      // Live microphone waveform levels
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        const actx = new AudioCtx()
        recAudioCtxRef.current = actx
        const src = actx.createMediaStreamSource(stream)
        const analyser = actx.createAnalyser()
        analyser.fftSize = 64
        src.connect(analyser)
        const buf = new Uint8Array(analyser.frequencyBinCount)
        const pump = () => {
          analyser.getByteFrequencyData(buf)
          const next = Array.from({ length: 20 }, (_, i) => {
            const val = buf[Math.floor((i / 20) * buf.length)] || 0
            return Math.max(14, Math.min(100, Math.round((val / 255) * 100)))
          })
          setRecBars(next)
          recRafRef.current = requestAnimationFrame(pump)
        }
        pump()
      } catch {}

      recorderRef.current = recorder
      recorder.start(250)
      setRecording(true)
      setRecMs(0)
      recTimerRef.current = setInterval(() => setRecMs(Date.now() - recStartRef.current), 200)
      if (soundsEnabled) playVoiceStart()
    } catch {
      cleanupRecorder()
      setRecError('Microphone permission denied')
      setTimeout(() => setRecError(''), 3000)
    }
  }

  function cancelRecording() {
    recCancelRef.current = true
    if (soundsEnabled) playVoiceStop()
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    } else {
      cleanupRecorder()
    }
  }

  function finishAndSendRecording() {
    recCancelRef.current = false
    if (soundsEnabled) playVoiceStop()
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    } else {
      cleanupRecorder()
    }
  }

  useEffect(() => () => cleanupRecorder(), [conversation?.id])
  const typingStopRef = useRef(null)
  const lastTypingPingRef = useRef(0)
  const isTypingActiveRef = useRef(false)

  function stopTypingNow(targetConvId = conversation?.id) {
    clearTimeout(typingStopRef.current)
    typingStopRef.current = null
    if (isTypingActiveRef.current) {
      isTypingActiveRef.current = false
      if (targetConvId) onTyping?.(targetConvId, false)
    }
  }

  function pingTyping(nextText) {
    const targetConvId = conversation?.id
    if (isBlocked || !targetConvId) return
    if (!nextText.trim()) {
      stopTypingNow(targetConvId)
      return
    }
    const now = Date.now()
    if (!isTypingActiveRef.current || now - lastTypingPingRef.current > 1000) {
      isTypingActiveRef.current = true
      lastTypingPingRef.current = now
      onTyping?.(targetConvId, true)
    }
    clearTimeout(typingStopRef.current)
    typingStopRef.current = setTimeout(() => {
      if (isTypingActiveRef.current) {
        isTypingActiveRef.current = false
        onTyping?.(targetConvId, false)
      }
    }, 2500)
  }

  useEffect(() => {
    const activeConvId = conversation?.id
    return () => {
      clearTimeout(typingStopRef.current)
      if (isTypingActiveRef.current && activeConvId) {
        isTypingActiveRef.current = false
        onTyping?.(activeConvId, false)
      }
    }
  }, [conversation?.id])

  const isMuted = Boolean(
    conversation?.mutedUntil === 'always' ||
      (typeof conversation?.mutedUntil === 'number' && conversation.mutedUntil > Date.now()),
  )

  function handleExportChat() {
    if (!conversation) return
    const lines = conversation.messages.map(
      (m) => `[${m.time}] ${m.senderName}: ${m.deletedForEveryone ? '(deleted)' : m.content}`,
    )
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${conversation.name.replace(/\s+/g, '_')}_chat.txt`
    a.click()
    URL.revokeObjectURL(url)
    setMenuOpen(false)
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation?.id, conversation?.messages?.length, conversation?.typingUsers?.length])

  if (!conversation) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <div className="text-center">
          <Sparkles className="mx-auto h-9 w-9 mb-3 opacity-60" style={{ color: 'var(--accent)' }} />
          <p className="text-base font-semibold">Select a chat to start messaging</p>
        </div>
      </main>
    )
  }

  const densityGap = density === 'compact' ? 'space-y-1' : density === 'airy' ? 'space-y-3.5' : 'space-y-2'
  const bubblePad = density === 'compact' ? 'px-2.5 py-1 text-[13px]' : density === 'airy' ? 'px-4 py-2.5 text-[15px]' : 'px-3 py-1.5 text-[14px]'
  const bubbleRadius = bubbleStyle === 'pill' ? 'rounded-[22px]' : bubbleStyle === 'minimal' ? 'rounded-lg' : 'rounded-xl'

  function handleSend(e) {
    e?.preventDefault()
    if (!draft.trim() || isBlocked) return
    stopTypingNow()
    onSendMessage(draft.trim(), replyTo)
    setDraft('')
    setReplyTo(null)
    setPickerOpen(false)
  }

  function handleFileChange(e) {
    const rawFile = e.target.files?.[0]
    e.target.value = ''
    if (!rawFile || isBlocked) return
    setPendingPhotoFile(rawFile)
  }

  const bgStyle = customWallpaperUrl
    ? { backgroundImage: `url(${customWallpaperUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : wallpaper.style

  return (
    <main className="relative flex h-full flex-1 flex-col overflow-hidden">
      {/* Wallpaper */}
      <div
        className={`pointer-events-none absolute inset-0 transition-all duration-300 ${customWallpaperUrl ? '' : wallpaper.className}`}
        style={{
          ...bgStyle,
          filter: `blur(${wallpaperBlur}px)`,
          transform: wallpaperBlur > 0 ? 'scale(1.06)' : 'none',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{ background: '#000', opacity: wallpaperDim / 100 }}
      />

      {/* Minimal WhatsApp-aligned Header */}
      <header
        className={`relative z-20 flex shrink-0 items-center justify-between border-b backdrop-blur-xl ${
          isMobile ? 'min-h-[58px] px-2' : 'h-[64px] px-4'
        }`}
        style={{
          background: 'var(--bg-pane)',
          borderColor: 'var(--border-subtle)',
          paddingTop: isMobile ? 'env(safe-area-inset-top)' : undefined,
        }}
      >
        <div className="flex items-center min-w-0 flex-1">
          {isMobile && onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to chats"
              className="mr-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full active:bg-white/10 cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleInfo}
            title="View chat info"
            className={`flex items-center gap-2.5 min-w-0 flex-1 rounded-xl text-left transition-colors hover:bg-white/5 cursor-pointer ${
              isMobile ? 'px-1 py-1.5' : 'px-2 py-1.5 -ml-2'
            }`}
          >
            <div className="relative shrink-0">
              <div
                className={`flex items-center justify-center rounded-full text-sm font-bold overflow-hidden ${
                  isMobile ? 'h-9 w-9' : 'h-10 w-10'
                }`}
                style={{ background: 'var(--bg-surface-hover)', color: 'var(--text-primary)' }}
              >
                {conversation.photoUrl ? (
                  <img src={conversation.photoUrl} alt={conversation.name} className="h-full w-full object-cover" />
                ) : (
                  conversation.avatar
                )}
              </div>
              {conversation.online && !isBlocked && (
                <span
                  className="online-pulse absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 bg-[#00a884]"
                  style={{ borderColor: 'var(--bg-pane)' }}
                />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="flex items-center gap-1 truncate text-[15px] font-semibold leading-tight">
                {conversation.name ? conversation.name.charAt(0).toUpperCase() + conversation.name.slice(1) : ''}
              </h2>
              <p className="truncate text-[11px] leading-tight mt-0.5" style={{ color: conversation.typingUsers?.length && showTyping && !isBlocked ? 'var(--accent)' : 'var(--text-secondary)' }}>
                {isBlocked
                  ? 'Blocked'
                  : conversation.typingUsers?.length && showTyping
                    ? `${conversation.typingUsers[0]} is typing...`
                    : conversation.subtitle}
              </p>
            </div>
          </button>
        </div>

        <div className="relative flex items-center gap-0.5 sm:gap-1 shrink-0">
          {conversation.type === 'DIRECT' && !isBlocked && (
            <>
              <button
                type="button"
                onClick={() => onStartCall?.('AUDIO')}
                title={!canCallPeer ? 'Call permission required — tap to request' : conversation.online ? 'Voice call' : 'User is offline'}
                aria-label="Voice call"
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                style={{
                  color: canCallPeer && conversation.online ? 'var(--text-primary)' : 'var(--text-muted)',
                  opacity: canCallPeer ? 1 : 0.6,
                }}
              >
                <Phone className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => onStartCall?.('VIDEO')}
                title={!canCallPeer ? 'Call permission required — tap to request' : conversation.online ? 'Video call' : 'User is offline'}
                aria-label="Video call"
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                style={{
                  color: canCallPeer && conversation.online ? 'var(--text-primary)' : 'var(--text-muted)',
                  opacity: canCallPeer ? 1 : 0.6,
                }}
              >
                <Video className="h-4.5 w-4.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setMenuOpen((o) => !o)
              setMuteSubmenu(false)
            }}
            title="More options"
            aria-label="More chat options"
            className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            style={{ color: menuOpen ? 'var(--accent)' : 'var(--text-secondary)' }}
          >
            <MoreVertical className="h-4.5 w-4.5" />
          </button>

          {/* 3-Dot Chat Menu */}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.95 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 top-11 z-40 w-56 rounded-2xl border p-1.5 shadow-2xl backdrop-blur-2xl"
                style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
              >
                <button
                  onClick={() => {
                    onToggleInfo()
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Info className="h-3.5 w-3.5 opacity-70" />
                  {conversation.type === 'GROUP' ? 'Group info' : 'Contact info'}
                </button>
                <button
                  onClick={() => {
                    setSearchOpen((s) => !s)
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5 opacity-70" />
                  Search in chat
                </button>
                <button
                  onClick={() => {
                    onOpenWallpaperSettings()
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <ImageIcon className="h-3.5 w-3.5 opacity-70" />
                  Chat wallpaper
                </button>
                <button
                  onClick={() => {
                    onTogglePin()
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Pin className="h-3.5 w-3.5 opacity-70" />
                  {conversation.pinned ? 'Unpin chat' : 'Pin chat'}
                </button>

                {/* Mute submenu */}
                {isMuted ? (
                  <button
                    onClick={() => {
                      onSetMute(null)
                      setMenuOpen(false)
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Bell className="h-3.5 w-3.5 opacity-70" />
                    Unmute notifications
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => setMuteSubmenu((m) => !m)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <BellOff className="h-3.5 w-3.5 opacity-70" />
                      Mute notifications
                    </button>
                    {muteSubmenu && (
                      <div className="ml-6 space-y-0.5 pb-1">
                        {[
                          { id: '1h', label: '1 hour' },
                          { id: '8h', label: '8 hours' },
                          { id: 'always', label: 'Until I change it' },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            onClick={() => {
                              onSetMute(opt.id)
                              setMenuOpen(false)
                              setMuteSubmenu(false)
                            }}
                            className="flex w-full rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}

                <button
                  onClick={handleExportChat}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 opacity-70" />
                  Export chat (.txt)
                </button>
                <button
                  onClick={() => {
                    onClearChat()
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Eraser className="h-3.5 w-3.5 opacity-70" />
                  Clear chat
                </button>

                {conversation.type === 'DIRECT' && (
                  <button
                    onClick={() => {
                      onToggleBlock()
                      setMenuOpen(false)
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    {isBlocked ? 'Unblock user' : 'Block user'}
                  </button>
                )}

                {conversation.type === 'GROUP' && (
                  <button
                    onClick={() => {
                      onExitGroup()
                      setMenuOpen(false)
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Exit group
                  </button>
                )}

                <button
                  onClick={() => {
                    onDeleteChat()
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete chat
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Inline Search in Chat Bar */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="relative z-20 flex items-center gap-2 border-b px-4 py-2 backdrop-blur-xl"
            style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
          >
            <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search messages in this chat..."
              className="flex-1 bg-transparent text-sm outline-none"
            />
            <button
              onClick={() => {
                setSearchQuery('')
                setSearchOpen(false)
              }}
              className="rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div
        className={`relative z-10 flex-1 overflow-y-auto py-3 ${isMobile ? 'px-3' : 'px-4 sm:px-8 py-4'}`}
        onClick={() => {
          if (isMobile && hoveredMsg) setHoveredMsg(null)
        }}
      >
        <div className="sticky top-0 z-10 mb-3 flex justify-center pointer-events-none">
          <span
            className="rounded-lg border px-3 py-1 text-[11px] font-medium backdrop-blur-md"
            style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            Today
          </span>
        </div>

        <div className={densityGap}>
          {/* Centered workspace privacy notice — disappears as soon as you send your first message */}
          {!conversation.messages.some((m) => m.senderId === 'me') && (
            <div className="flex justify-center py-2">
              <div
                className="flex max-w-sm items-start gap-2 rounded-xl border px-3.5 py-2.5 text-center text-[11px] leading-relaxed shadow-sm backdrop-blur-md"
                style={{
                  background: 'var(--bg-pane)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <p>
                  <Lock className="mr-1 -mt-0.5 inline h-3 w-3" style={{ color: 'var(--accent)' }} />
                  <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Private to your workspace.
                  </strong>{' '}
                  Only members of this chat can read or share messages here. Say hi to get started.
                </p>
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {conversation.messages
              .filter((m) =>
                !searchQuery.trim()
                  ? true
                  : m.content?.toLowerCase().includes(searchQuery.toLowerCase()),
              )
              .map((msg) => {
              const isMe = msg.senderId === 'me'
              const isHovered = hoveredMsg === msg.id
              const isDeleted = Boolean(msg.deletedForEveryone)

              return (
                <motion.div
                  key={msg.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className={`group relative flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    onMouseEnter={() => {
                      if (!isMobile) setHoveredMsg(msg.id)
                    }}
                    onMouseLeave={() => {
                      if (!isMobile) setHoveredMsg(null)
                    }}
                    onClick={(e) => {
                      if (!isMobile || isDeleted) return
                      e.stopPropagation()
                      setHoveredMsg((prev) => (prev === msg.id ? null : msg.id))
                    }}
                    className={`relative ${isMobile ? 'max-w-[82%]' : 'max-w-[78%] sm:max-w-[65%]'} ${isMe ? 'items-end' : 'items-start'} flex flex-col`}
                  >
                    {/* Hover action bar */}
                    <AnimatePresence>
                      {isHovered && !isDeleted && (
                        <motion.div
                          initial={{ opacity: 0, y: 5, scale: 0.94 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 3, scale: 0.94 }}
                          className={`absolute -top-9 z-30 flex items-center gap-0.5 rounded-full border px-1.5 py-1 shadow-lg backdrop-blur-xl ${isMe ? 'right-0' : 'left-0'}`}
                          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
                        >
                          {QUICK_EMOJIS.slice(0, 4).map((emoji) => (
                            <motion.button
                              key={emoji}
                              whileHover={{ scale: 1.3 }}
                              whileTap={{ scale: 0.85 }}
                              onClick={() => onToggleReaction(msg.id, emoji)}
                              className="px-1 text-sm cursor-pointer"
                            >
                              {emoji}
                            </motion.button>
                          ))}
                          <span className="mx-1 h-3.5 w-px" style={{ background: 'var(--border-subtle)' }} />
                          <button onClick={() => setReplyTo(msg)} title="Reply" className="rounded-full p-1 hover:bg-white/10 cursor-pointer">
                            <Reply className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => onToggleStar(msg.id)} title="Star" className="rounded-full p-1 hover:bg-white/10 cursor-pointer">
                            <Star
                              className="h-3.5 w-3.5"
                              fill={msg.starred ? '#eab308' : 'none'}
                              style={{ color: msg.starred ? '#eab308' : 'currentColor' }}
                            />
                          </button>
                          <button onClick={() => setDeleteTarget(msg)} title="Delete message" className="rounded-full p-1 hover:bg-rose-500/15 text-rose-400 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Bubble */}
                    <div
                      className={`relative ${bubbleRadius} ${bubblePad} border shadow-sm transition-all ${isMe ? 'rounded-tr-sm' : 'rounded-tl-sm'}`}
                      style={
                        isMe
                          ? {
                              background: 'var(--bubble-out)',
                              borderColor: 'transparent',
                              color: 'var(--bubble-out-ink)',
                            }
                          : {
                              background: 'var(--bubble-in)',
                              borderColor: 'var(--bubble-in-border)',
                              color: 'var(--text-primary)',
                            }
                      }
                    >
                      {!isMe && conversation.type === 'GROUP' && !isDeleted && (
                        <div className="mb-0.5 text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                          {msg.senderName}
                        </div>
                      )}

                      {isDeleted ? (
                        <p className="flex items-center gap-1.5 italic text-xs opacity-65">
                          <Ban className="h-3.5 w-3.5" />
                          This message was deleted
                        </p>
                      ) : (
                        <>
                          {msg.replyTo && (
                            <div
                              className="mb-1.5 rounded-lg border-l-2 px-2.5 py-1 text-[11px]"
                              style={{ background: 'rgba(0,0,0,0.14)', borderColor: 'var(--accent)' }}
                            >
                              <div className="font-semibold" style={{ color: 'var(--accent)' }}>{msg.replyTo.senderName}</div>
                              <div className="truncate opacity-80">{msg.replyTo.content}</div>
                            </div>
                          )}

                          {(msg.kind === 'voice' || msg.msgType === 'AUDIO') && (
                            <VoiceNoteBubble msg={msg} isMe={isMe} />
                          )}

                          {(msg.kind === 'image' || msg.msgType === 'IMAGE') && (
                            <>
                              <ImageMessageBubble msg={msg} onOpenLightbox={setLightboxImg} />
                              {msg.content && msg.content !== '📷 Photo' && msg.content !== 'Photo' && (
                                <p className="mt-1 px-0.5 text-[13.5px] leading-snug whitespace-pre-wrap">
                                  {msg.content}
                                </p>
                              )}
                            </>
                          )}

                          {msg.kind === 'gif' && msg.gif && (
                            msg.gif.url ? (
                              <div className="mb-1 overflow-hidden rounded-xl">
                                <img
                                  src={msg.gif.url}
                                  alt={msg.gif.title || 'GIF'}
                                  className="max-h-56 w-56 rounded-xl object-cover"
                                />
                              </div>
                            ) : (
                              <div className={`mb-1 flex w-48 flex-col items-center justify-center rounded-xl bg-gradient-to-br ${msg.gif.gradient} p-3 text-[#09090b]`}>
                                <span className="text-3xl mb-0.5">{msg.gif.emoji}</span>
                                <span className="text-xs font-extrabold">{msg.gif.title}</span>
                                <span className="text-[10px] font-medium opacity-75">{msg.gif.subtitle}</span>
                              </div>
                            )
                          )}

                          {msg.kind !== 'gif' && msg.msgType !== 'IMAGE' && msg.msgType !== 'AUDIO' && msg.kind !== 'image' && msg.kind !== 'voice' && (
                            <p className="whitespace-pre-wrap leading-relaxed pb-[2px]">
                              <span>{msg.content}</span>
                              {/* Invisible inline spacer keeps text from overlapping the corner-pinned timestamp */}
                              <span
                                aria-hidden="true"
                                className={`inline-block ${isMe && showReadReceipts ? 'w-[84px]' : 'w-[56px]'} h-[1px]`}
                              />
                            </p>
                          )}

                          {(msg.kind === 'gif' || msg.msgType === 'IMAGE' || msg.msgType === 'AUDIO' || msg.kind === 'image' || msg.kind === 'voice') && (
                            <div className="h-3.5" />
                          )}

                          <span
                            className="absolute bottom-[3px] right-[8px] inline-flex items-center gap-1 whitespace-nowrap font-mono text-[10px] leading-none select-none pointer-events-none"
                          >
                            {msg.starred && <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />}
                            <span className="opacity-70">{msg.time}</span>
                            {isMe && showReadReceipts && <ReadStatus status={msg.status} size={14} />}
                          </span>
                        </>
                      )}

                      {isDeleted && (
                        <span className="absolute bottom-[3px] right-[8px] inline-flex items-center gap-1 whitespace-nowrap font-mono text-[10px] leading-none opacity-65 select-none pointer-events-none">
                          <span>{msg.time}</span>
                        </span>
                      )}
                    </div>

                    {/* Reaction Pills */}
                    {!isDeleted && msg.reactions && Object.keys(msg.reactions).length > 0 && (
                      <div className={`mt-1 flex flex-wrap gap-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                        {Object.entries(msg.reactions).map(([emoji, count]) => (
                          <button
                            key={emoji}
                            onClick={() => onToggleReaction(msg.id, emoji)}
                            className="flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] cursor-pointer"
                            style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
                          >
                            <span>{emoji}</span>
                            <span className="font-mono text-[10px] opacity-80">{count}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>

          {conversation.typingUsers?.length > 0 && showTyping && !isBlocked && (
            <div className="flex items-center gap-2">
              <div
                className="flex items-center gap-1 rounded-xl border px-3 py-2"
                style={{ background: 'var(--bubble-in)', borderColor: 'var(--bubble-in-border)' }}
              >
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    animate={{ y: [0, -4, 0] }}
                    transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.14 }}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: 'var(--text-secondary)' }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Delete Message Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDeleteTarget(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.94, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-2xl border p-5 shadow-2xl"
              style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
            >
              <h3 className="text-base font-bold mb-1">Delete message?</h3>
              <p className="text-xs mb-4" style={{ color: 'var(--text-secondary)' }}>
                Choose who this message should be deleted for.
              </p>
              <div className="flex flex-col gap-2">
                {deleteTarget.senderId === 'me' && (
                  <button
                    onClick={() => {
                      onDeleteMessage(deleteTarget.id, 'everyone')
                      setDeleteTarget(null)
                    }}
                    className="w-full rounded-xl bg-rose-500/15 py-2.5 text-xs font-bold text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                  >
                    Delete for everyone
                  </button>
                )}
                <button
                  onClick={() => {
                    onDeleteMessage(deleteTarget.id, 'me')
                    setDeleteTarget(null)
                  }}
                  className="w-full rounded-xl py-2.5 text-xs font-bold hover:bg-white/10 cursor-pointer"
                  style={{ background: 'var(--bg-surface)' }}
                >
                  Delete for me
                </button>
                <button
                  onClick={() => setDeleteTarget(null)}
                  className="w-full rounded-xl py-2 text-xs font-medium opacity-70 hover:opacity-100 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer OR Blocked / Announcement Banner */}
      <div
        className={`relative z-20 pt-2 ${isMobile ? 'px-2' : 'px-4 pb-3'}`}
        style={{
          background: isMobile ? 'transparent' : 'var(--bg-pane)',
          borderTop: isMobile ? 'none' : '1px solid var(--border-subtle)',
          paddingBottom: isMobile ? 'max(0.5rem, env(safe-area-inset-bottom))' : undefined,
        }}
      >
        {conversation.readOnly && userRole === 'MEMBER' ? (
          <div className="flex items-center justify-center py-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Only workspace admins and moderators can post in this announcement channel.
          </div>
        ) : isBlocked ? (
          <div className="flex items-center justify-center gap-3 py-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <span>You blocked {conversation.name}. Unblock to send messages.</span>
            <button
              onClick={onUnblock}
              className="rounded-lg px-3 py-1 font-semibold cursor-pointer"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              Unblock
            </button>
          </div>
        ) : (
          <>
            <AnimatePresence>
              {pickerOpen && (
                <EmojiGifPicker
                  onPickEmoji={(emoji) => setDraft((d) => d + emoji)}
                  onPickGif={(gif) => {
                    onSendGif(gif)
                    setPickerOpen(false)
                  }}
                  onClose={() => setPickerOpen(false)}
                  theme={document.documentElement.classList.contains('light') ? 'light' : 'dark'}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {replyTo && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="mb-2 flex items-center justify-between rounded-xl border-l-4 px-3 py-1.5"
                  style={{ background: 'var(--bg-surface)', borderLeftColor: 'var(--accent)' }}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                      Replying to {replyTo.senderName}
                    </p>
                    <p className="truncate text-xs opacity-75">{replyTo.content}</p>
                  </div>
                  <button onClick={() => setReplyTo(null)} className="rounded-lg p-1 hover:bg-white/10 cursor-pointer">
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {recError && (
              <p className="mb-1.5 text-center text-[11px] font-medium text-rose-400">{recError}</p>
            )}

            {recording ? (
              <div
                className="flex items-center gap-2.5 rounded-full border px-2 py-1.5 shadow-lg"
                style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
              >
                <button
                  type="button"
                  onClick={cancelRecording}
                  aria-label="Discard voice recording"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                >
                  <Trash2 className="h-4.5 w-4.5" />
                </button>
                <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-rose-500" />
                <span className="shrink-0 font-mono text-xs font-semibold tabular-nums">
                  {formatDurationMs(recMs)}
                </span>
                <div className="flex h-7 flex-1 items-center gap-[2.5px] overflow-hidden px-1">
                  {recBars.map((h, i) => (
                    <span
                      key={i}
                      className="flex-1 rounded-full transition-all duration-75"
                      style={{ height: `${h}%`, background: 'var(--accent)' }}
                    />
                  ))}
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={finishAndSendRecording}
                  aria-label="Send voice note"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-md cursor-pointer"
                  style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
                >
                  <Send className="h-4.5 w-4.5" />
                </motion.button>
              </div>
            ) : (
            <form onSubmit={handleSend} className={`flex items-center ${isMobile ? 'gap-1.5' : 'gap-2'}`}>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              {isMobile ? (
                <div
                  className="flex flex-1 items-center gap-1 rounded-full border px-1.5 py-1 shadow-sm"
                  style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
                >
                  <button
                    type="button"
                    onClick={() => setPickerOpen((o) => !o)}
                    title="Emojis & GIFs"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full cursor-pointer"
                    style={{ color: pickerOpen ? 'var(--accent)' : 'var(--text-secondary)' }}
                  >
                    <Smile className="h-5 w-5" />
                  </button>
                  <input
                    value={draft}
                    autoCapitalize="sentences"
                    onChange={(e) => {
                      const val = e.target.value
                      const next = draft === '' && val.length === 1 && /^[a-z]$/.test(val) ? val.toUpperCase() : val
                      setDraft(next)
                      pingTyping(next)
                    }}
                    onInput={(e) => {
                      const val = e.currentTarget.value
                      if (val) pingTyping(val)
                    }}
                    onCompositionUpdate={(e) => {
                      const val = e.currentTarget.value || e.data || 'x'
                      pingTyping(val)
                    }}
                    placeholder="Message"
                    className="flex-1 min-w-0 bg-transparent py-1.5 text-[16px] outline-none placeholder:text-[var(--text-muted)]"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    title="Attach photo"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full cursor-pointer"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Paperclip className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setPickerOpen((o) => !o)}
                    title="Emojis & GIFs"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                    style={{ color: pickerOpen ? 'var(--accent)' : 'var(--text-secondary)' }}
                  >
                    <Smile className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    title="Attach photo"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Paperclip className="h-5 w-5" />
                  </button>
                  <input
                    value={draft}
                    autoCapitalize="sentences"
                    onChange={(e) => {
                      const val = e.target.value
                      const next = draft === '' && val.length === 1 && /^[a-z]$/.test(val) ? val.toUpperCase() : val
                      setDraft(next)
                      pingTyping(next)
                    }}
                    onInput={(e) => {
                      const val = e.currentTarget.value
                      if (val) pingTyping(val)
                    }}
                    onCompositionUpdate={(e) => {
                      const val = e.currentTarget.value || e.data || 'x'
                      pingTyping(val)
                    }}
                    onBlur={() => stopTypingNow()}
                    placeholder="Type a message"
                    className="flex-1 rounded-xl px-4 py-2.5 text-sm outline-none placeholder:text-[var(--text-muted)]"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                </>
              )}
              {draft.trim() ? (
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.92 }}
                  className={`flex shrink-0 items-center justify-center rounded-full shadow-md cursor-pointer ${
                    isMobile ? 'h-11 w-11' : 'h-10 w-10'
                  }`}
                  style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
                  aria-label="Send message"
                >
                  <Send className="h-4.5 w-4.5" />
                </motion.button>
              ) : (
                <button
                  type="button"
                  onClick={startRecording}
                  title="Record voice note"
                  aria-label="Record voice note"
                  className={`flex shrink-0 items-center justify-center rounded-full cursor-pointer ${
                    isMobile ? 'h-11 w-11 shadow-md' : 'h-10 w-10 hover:bg-white/10'
                  }`}
                  style={
                    isMobile
                      ? { background: 'var(--accent)', color: 'var(--accent-ink)' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  <Mic className="h-5 w-5" />
                </button>
              )}
            </form>
            )}
          </>
        )}
      </div>

      {/* WhatsApp-style Photo Preview & Editor before sending */}
      <AnimatePresence>
        {pendingPhotoFile && (
          <PhotoEditorModal
            file={pendingPhotoFile}
            onCancel={() => setPendingPhotoFile(null)}
            onSend={(editedFile, caption, localUrl) => {
              setPendingPhotoFile(null)
              onSendImage?.(editedFile, localUrl, caption)
            }}
          />
        )}
      </AnimatePresence>

      {/* Full-screen Image Lightbox */}
      <ImageLightbox image={lightboxImg} onClose={() => setLightboxImg(null)} />
    </main>
  )
}

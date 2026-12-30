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
  Check,
  CheckCheck,
  X,
  Phone,
  Video,
  Sparkles,
  Image as ImageIcon,
  Hash,
} from 'lucide-react'
import { QUICK_EMOJIS } from '../data/mockData'
import EmojiGifPicker from './EmojiGifPicker'

function VoiceCard({ duration, accent }) {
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
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full cursor-pointer"
        style={{ background: accent ? 'var(--accent)' : 'rgba(255,255,255,0.14)', color: accent ? 'var(--accent-ink)' : 'var(--text-primary)' }}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
      </motion.button>
      <div className="flex h-7 items-center gap-[3px]">
        {bars.map((h, i) => (
          <motion.span
            key={i}
            animate={playing ? { scaleY: [0.4, 1.15, 0.55] } : { scaleY: 1 }}
            transition={{ repeat: playing ? Infinity : 0, duration: 0.7, delay: i * 0.04 }}
            className="w-[3px] origin-center rounded-full"
            style={{
              height: `${h}%`,
              background: accent ? 'var(--accent)' : 'currentColor',
              opacity: playing ? 1 : 0.65,
            }}
          />
        ))}
      </div>
      <span className="font-mono text-[11px] opacity-75">{duration}</span>
    </div>
  )
}

function StatusTick({ status }) {
  if (status === 'sent') return <Check className="h-3.5 w-3.5 opacity-60" />
  if (status === 'delivered') return <CheckCheck className="h-3.5 w-3.5 opacity-70" />
  return <CheckCheck className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
}

export default function ChatCanvas({
  conversation,
  wallpaper,
  wallpaperBlur,
  wallpaperDim,
  customWallpaperUrl,
  bubbleStyle,
  density,
  showTyping,
  showReadReceipts,
  onSendMessage,
  onSendGif,
  onSendVoice,
  onSendImage,
  onToggleReaction,
  onToggleStar,
  onToggleInfo,
  infoOpen,
  onOpenWallpaperSettings,
}) {
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [hoveredMsg, setHoveredMsg] = useState(null)
  const fileRef = useRef(null)
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation?.id, conversation?.messages?.length])

  if (!conversation) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <div className="text-center">
          <Sparkles className="mx-auto h-10 w-10 mb-3" style={{ color: 'var(--accent)' }} />
          <p className="text-lg font-bold">Select a conversation</p>
        </div>
      </main>
    )
  }

  const densityGap = density === 'compact' ? 'space-y-1.5' : density === 'airy' ? 'space-y-5' : 'space-y-3'
  const bubblePad = density === 'compact' ? 'px-3 py-1.5 text-[13px]' : density === 'airy' ? 'px-4.5 py-3 text-[15px]' : 'px-4 py-2.5 text-sm'
  const bubbleRadius = bubbleStyle === 'pill' ? 'rounded-[24px]' : bubbleStyle === 'minimal' ? 'rounded-xl' : 'rounded-2xl'

  function handleSend(e) {
    e?.preventDefault()
    if (!draft.trim()) return
    onSendMessage(draft.trim(), replyTo)
    setDraft('')
    setReplyTo(null)
    setPickerOpen(false)
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onSendImage(file.name, reader.result)
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const bgStyle = customWallpaperUrl
    ? {
        backgroundImage: `url(${customWallpaperUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : wallpaper.style

  return (
    <main className="relative flex h-full flex-1 flex-col overflow-hidden">
      {/* Live Customizable Wallpaper Layer */}
      <div
        className={`pointer-events-none absolute inset-0 transition-all duration-500 ${customWallpaperUrl ? '' : wallpaper.className}`}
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

      {/* Top Glass Header */}
      <header
        className="relative z-20 flex h-[68px] shrink-0 items-center justify-between border-b px-5 backdrop-blur-2xl"
        style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0">
            <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${conversation.grad} text-sm font-extrabold text-[#09090b] shadow-lg`}>
              {conversation.avatar}
            </div>
            {conversation.online && (
              <span className="online-pulse absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0e0e12] bg-emerald-400" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 truncate text-base font-extrabold tracking-tight">
              {conversation.type === 'GROUP' && <Hash className="h-4 w-4 opacity-60" />}
              {conversation.name}
            </h2>
            <p className="truncate text-xs" style={{ color: conversation.typingUsers?.length && showTyping ? 'var(--accent)' : 'var(--text-secondary)' }}>
              {conversation.typingUsers?.length && showTyping
                ? `${conversation.typingUsers[0]} is typing...`
                : conversation.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={onOpenWallpaperSettings}
            title="Customize Wallpaper & Theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer"
            style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
          >
            <ImageIcon className="h-4 w-4" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            title="Voice Call (Coming Soon)"
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer"
            style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
          >
            <Phone className="h-4 w-4" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            title="Video Call (Coming Soon)"
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer"
            style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
          >
            <Video className="h-4 w-4" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={onToggleInfo}
            title="Chat Info Drawer"
            className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer"
            style={{
              background: infoOpen ? 'var(--accent)' : 'var(--bg-surface)',
              color: infoOpen ? 'var(--accent-ink)' : 'var(--text-secondary)',
            }}
          >
            <Info className="h-4 w-4" />
          </motion.button>
        </div>
      </header>

      {/* Message Stream */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 py-5">
        {/* Floating Date Pill */}
        <div className="sticky top-0 z-10 mb-4 flex justify-center pointer-events-none">
          <span
            className="rounded-full border px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur-xl shadow-sm"
            style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            Today
          </span>
        </div>

        <div className={densityGap}>
          <AnimatePresence initial={false}>
            {conversation.messages.map((msg) => {
              const isMe = msg.senderId === 'me'
              const isHovered = hoveredMsg === msg.id
              return (
                <motion.div
                  key={msg.id}
                  layout
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  onMouseEnter={() => setHoveredMsg(msg.id)}
                  onMouseLeave={() => setHoveredMsg(null)}
                  className={`group relative flex items-end gap-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMe && (
                    <div
                      className={`mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${msg.grad || 'from-violet-500 to-cyan-500'} text-[11px] font-extrabold text-[#09090b]`}
                    >
                      {msg.avatar || msg.senderName?.[0] || '?'}
                    </div>
                  )}

                  <div className={`relative max-w-[76%] sm:max-w-[66%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                    {/* Hover-reveal Reaction & Action Bar */}
                    <AnimatePresence>
                      {isHovered && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.92 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.92 }}
                          className={`absolute -top-9 z-30 flex items-center gap-0.5 rounded-full border px-1.5 py-1 shadow-xl backdrop-blur-2xl ${isMe ? 'right-0' : 'left-0'}`}
                          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
                        >
                          {QUICK_EMOJIS.slice(0, 5).map((emoji) => (
                            <motion.button
                              key={emoji}
                              whileHover={{ scale: 1.35 }}
                              whileTap={{ scale: 0.85 }}
                              onClick={() => onToggleReaction(msg.id, emoji)}
                              className="px-1 text-sm cursor-pointer"
                            >
                              {emoji}
                            </motion.button>
                          ))}
                          <span className="mx-1 h-3.5 w-px" style={{ background: 'var(--border-subtle)' }} />
                          <button
                            onClick={() => setReplyTo(msg)}
                            title="Reply"
                            className="rounded-full p-1 hover:bg-white/10 cursor-pointer"
                          >
                            <Reply className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onToggleStar(msg.id)}
                            title="Star message"
                            className="rounded-full p-1 hover:bg-white/10 cursor-pointer"
                          >
                            <Star
                              className="h-3.5 w-3.5"
                              fill={msg.starred ? '#fbbf24' : 'none'}
                              style={{ color: msg.starred ? '#fbbf24' : 'currentColor' }}
                            />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {!isMe && conversation.type === 'GROUP' && (
                      <span className="mb-1 ml-1 text-[11px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                        {msg.senderName}
                      </span>
                    )}

                    {/* Message Bubble */}
                    <div
                      className={`${bubbleRadius} ${bubblePad} border shadow-lg backdrop-blur-xl transition-all ${isMe ? 'rounded-br-md' : 'rounded-bl-md'}`}
                      style={
                        isMe
                          ? bubbleStyle === 'minimal'
                            ? {
                                background: 'rgb(var(--accent-rgb) / 0.16)',
                                borderColor: 'rgb(var(--accent-rgb) / 0.45)',
                                color: 'var(--text-primary)',
                              }
                            : {
                                background: 'var(--accent)',
                                borderColor: 'transparent',
                                color: 'var(--accent-ink)',
                              }
                          : {
                              background: 'var(--bubble-in)',
                              borderColor: 'var(--bubble-in-border)',
                              color: 'var(--text-primary)',
                            }
                      }
                    >
                      {/* Reply quote */}
                      {msg.replyTo && (
                        <div
                          className="mb-2 rounded-xl border-l-2 px-2.5 py-1.5 text-[11px]"
                          style={{
                            background: isMe && bubbleStyle !== 'minimal' ? 'rgba(0,0,0,0.12)' : 'var(--bg-surface)',
                            borderColor: isMe && bubbleStyle !== 'minimal' ? '#09090b' : 'var(--accent)',
                          }}
                        >
                          <div className="font-bold opacity-90">{msg.replyTo.senderName}</div>
                          <div className="truncate opacity-75">{msg.replyTo.content}</div>
                        </div>
                      )}

                      {msg.kind === 'voice' && (
                        <VoiceCard duration={msg.duration || '0:24'} accent={!isMe} />
                      )}

                      {msg.kind === 'image' && (
                        <div className="mb-2 overflow-hidden rounded-xl border border-white/10">
                          {msg.imageUrl ? (
                            <img src={msg.imageUrl} alt={msg.imageTitle} className="max-h-56 w-full object-cover" />
                          ) : (
                            <div className={`flex h-36 w-60 flex-col items-center justify-center bg-gradient-to-br ${msg.imageGrad || 'from-cyan-500/30 to-violet-500/30'} p-3`}>
                              <ImageIcon className="h-8 w-8 opacity-80 mb-1" />
                              <span className="font-mono text-[11px] font-semibold">{msg.imageTitle}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {msg.kind === 'gif' && msg.gif && (
                        <motion.div
                          animate={{ scale: [1, 1.02, 1] }}
                          transition={{ repeat: Infinity, duration: 2.8 }}
                          className={`mb-1 flex w-52 flex-col items-center justify-center rounded-xl bg-gradient-to-br ${msg.gif.gradient} p-4 text-[#09090b] shadow-inner`}
                        >
                          <span className="text-4xl mb-1">{msg.gif.emoji}</span>
                          <span className="text-sm font-extrabold tracking-tight">{msg.gif.title}</span>
                          <span className="text-[10px] font-bold opacity-80">{msg.gif.subtitle}</span>
                        </motion.div>
                      )}

                      {msg.kind !== 'gif' && (
                        <p className="whitespace-pre-wrap leading-relaxed font-medium">{msg.content}</p>
                      )}

                      <div className={`mt-1 flex items-center justify-end gap-1.5 font-mono text-[10px] ${isMe && bubbleStyle !== 'minimal' ? 'opacity-70' : 'opacity-55'}`}>
                        {msg.starred && <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />}
                        <span>{msg.time}</span>
                        {isMe && showReadReceipts && <StatusTick status={msg.status} />}
                      </div>
                    </div>

                    {/* Reaction Pills */}
                    {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                      <div className={`mt-1 flex flex-wrap gap-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                        {Object.entries(msg.reactions).map(([emoji, count]) => (
                          <motion.button
                            key={emoji}
                            whileHover={{ scale: 1.12 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => onToggleReaction(msg.id, emoji)}
                            className="flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold backdrop-blur-xl cursor-pointer"
                            style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
                          >
                            <span>{emoji}</span>
                            <span className="font-mono text-[10px] opacity-80">{count}</span>
                          </motion.button>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>

          {/* Animated Typing Wave */}
          {conversation.typingUsers?.length > 0 && showTyping && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2.5"
            >
              <div
                className="flex items-center gap-1.5 rounded-full border px-3.5 py-2 backdrop-blur-xl"
                style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
              >
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 0.85, delay: i * 0.14 }}
                    className="h-2 w-2 rounded-full"
                    style={{ background: 'var(--accent)' }}
                  />
                ))}
                <span className="ml-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {conversation.typingUsers[0]} is typing
                </span>
              </div>
            </motion.div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Composer */}
      <div className="relative z-20 px-4 pb-4 pt-2">
        <AnimatePresence>
          {pickerOpen && (
            <EmojiGifPicker
              onPickEmoji={(emoji) => setDraft((d) => d + emoji)}
              onPickGif={(gif) => {
                onSendGif(gif)
                setPickerOpen(false)
              }}
              onClose={() => setPickerOpen(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {replyTo && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="mb-2 flex items-center justify-between rounded-2xl border-l-4 px-3.5 py-2 backdrop-blur-2xl"
              style={{ background: 'var(--bg-pane)', borderLeftColor: 'var(--accent)' }}
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold" style={{ color: 'var(--accent)' }}>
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

        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 rounded-3xl border p-2 backdrop-blur-2xl shadow-2xl transition-all focus-within:border-[var(--accent)]"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
        >
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />

          <motion.button
            type="button"
            whileHover={{ scale: 1.12, rotate: -6 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setPickerOpen((o) => !o)}
            title="Emojis & GIFs"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl cursor-pointer"
            style={{ background: 'var(--bg-surface)', color: pickerOpen ? 'var(--accent)' : 'var(--text-secondary)' }}
          >
            <Smile className="h-5 w-5" />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => fileRef.current?.click()}
            title="Attach image"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl cursor-pointer"
            style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
          >
            <Paperclip className="h-5 w-5" />
          </motion.button>

          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message ${conversation.type === 'GROUP' ? '#' : ''}${conversation.name}...`}
            className="flex-1 bg-transparent px-2 text-sm font-medium outline-none placeholder:text-[var(--text-muted)]"
          />

          <motion.button
            type="button"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onSendVoice}
            title="Send voice note"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl cursor-pointer"
            style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
          >
            <Mic className="h-5 w-5" />
          </motion.button>

          <motion.button
            type="submit"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            disabled={!draft.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl accent-glow cursor-pointer disabled:opacity-40 disabled:shadow-none"
            style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
            aria-label="Send message"
          >
            <Send className="h-4.5 w-4.5" />
          </motion.button>
        </form>
      </div>
    </main>
  )
}

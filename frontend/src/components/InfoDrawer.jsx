import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronLeft,
  Pin,
  BellOff,
  Bell,
  Camera,
  ShieldCheck,
  Users,
  Trash2,
  LogOut,
  Ban,
  Eraser,
  Phone,
} from 'lucide-react'
import { ImageMessageBubble } from './MediaBubbles'

export default function InfoDrawer({
  conversation,
  onClose,
  onTogglePin,
  onSetMute,
  onUpdateGroupPhoto,
  wallpaperId,
  onSelectWallpaper,
  onClearChat,
  onDeleteChat,
  onExitGroup,
  isBlocked,
  onToggleBlock,
  allowCallFromPeer = false,
  callPolicy = 'ALLOWLIST',
  onToggleCallPermission,
}) {
  const [muteMenuOpen, setMuteMenuOpen] = useState(false)
  const photoRef = useRef(null)
  const isGroupAdmin =
    conversation.type === 'GROUP' &&
    Boolean(conversation.members?.some((m) => m.id === 'me' && m.role === 'ADMIN'))

  function handleGroupPhotoChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onUpdateGroupPhoto?.(reader.result)
    reader.readAsDataURL(file)
    e.target.value = ''
  }
  const isMuted = Boolean(
    conversation.mutedUntil === 'always' ||
      (typeof conversation.mutedUntil === 'number' && conversation.mutedUntil > Date.now()),
  )
  const muteLabel = !isMuted
    ? 'Mute'
    : conversation.mutedUntil === 'always'
      ? 'Muted'
      : `Muted • ${Math.max(1, Math.ceil((conversation.mutedUntil - Date.now()) / (60 * 60 * 1000)))}h`
  const mediaMessages = conversation.messages.filter(
    (m) => !m.deletedForEveryone && (m.kind === 'image' || m.msgType === 'IMAGE' || m.kind === 'gif'),
  )

  return (
    <motion.main
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="flex h-full flex-1 flex-col overflow-y-auto"
      style={{ background: 'var(--bg-app)' }}
    >
      {/* Top Bar */}
      <header
        className="sticky top-0 z-20 flex min-h-[58px] sm:h-[64px] shrink-0 items-center gap-2 border-b px-3 sm:px-5 backdrop-blur-xl"
        style={{
          background: 'var(--bg-pane)',
          borderColor: 'var(--border-subtle)',
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold hover:bg-white/5 cursor-pointer"
          style={{ color: 'var(--accent)' }}
        >
          <ChevronLeft className="h-4.5 w-4.5" />
          Back to chat
        </button>
        <span className="text-sm font-semibold opacity-60">• {conversation.type === 'GROUP' ? 'Group Info' : 'Contact Info'}</span>
      </header>

      <div className="mx-auto w-full max-w-2xl px-4 sm:px-6 py-5 sm:py-8 pb-10 space-y-4 sm:space-y-5">
        {/* Hero Profile Card */}
        <section
          className="flex flex-col items-center rounded-2xl border p-8 text-center"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="relative mb-4">
            <div
              className="flex h-28 w-28 items-center justify-center rounded-full text-3xl font-bold overflow-hidden"
              style={{ background: 'var(--bg-surface-hover)', color: 'var(--text-primary)' }}
            >
              {conversation.photoUrl ? (
                <img src={conversation.photoUrl} alt={conversation.name} className="h-full w-full object-cover" />
              ) : (
                conversation.avatar
              )}
            </div>
            {isGroupAdmin && (
              <>
                <input
                  ref={photoRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleGroupPhotoChange}
                />
                <button
                  type="button"
                  onClick={() => photoRef.current?.click()}
                  title="Update group photo (Admin)"
                  aria-label="Update group photo"
                  className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#111b21] shadow-md cursor-pointer hover:opacity-90"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  <Camera className="h-4 w-4" />
                </button>
              </>
            )}
            {conversation.online && !isBlocked && !isGroupAdmin && (
              <span className="online-pulse absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-[#111b21] bg-[#00a884]" />
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            {conversation.name ? conversation.name.charAt(0).toUpperCase() + conversation.name.slice(1) : ''}
          </h1>
          {conversation.description && (
            <p className="mt-1.5 max-w-md text-sm" style={{ color: 'var(--text-primary)' }}>
              {conversation.description}
            </p>
          )}
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {isBlocked ? 'Blocked' : conversation.subtitle}
          </p>

          <div className="mt-5 flex gap-2.5">
            <button
              onClick={onTogglePin}
              className="flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{
                background: conversation.pinned ? 'rgb(var(--accent-rgb) / 0.14)' : 'var(--bg-surface)',
                borderColor: conversation.pinned ? 'var(--accent)' : 'var(--border-subtle)',
                color: conversation.pinned ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              <Pin className="h-3.5 w-3.5" />
              {conversation.pinned ? 'Pinned' : 'Pin chat'}
            </button>

            <div className="relative">
              <button
                onClick={() => {
                  if (isMuted) {
                    onSetMute(null)
                    setMuteMenuOpen(false)
                  } else {
                    setMuteMenuOpen((o) => !o)
                  }
                }}
                className="flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{
                  background: isMuted ? 'rgb(var(--accent-rgb) / 0.14)' : 'var(--bg-surface)',
                  borderColor: isMuted ? 'var(--accent)' : 'var(--border-subtle)',
                  color: isMuted ? 'var(--accent)' : 'var(--text-primary)',
                }}
              >
                {isMuted ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                {isMuted ? `${muteLabel} (Unmute)` : 'Mute'}
              </button>

              <AnimatePresence>
                {muteMenuOpen && !isMuted && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.95 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-1/2 top-11 z-30 w-48 -translate-x-1/2 overflow-hidden rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl"
                    style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
                  >
                    {[
                      { id: '1h', label: '1 hour' },
                      { id: '8h', label: '8 hours' },
                      { id: 'always', label: 'Until I change it' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => {
                          onSetMute(opt.id)
                          setMuteMenuOpen(false)
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-white/10 cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* Call Privacy Permission (1:1 Direct chats only) */}
        {conversation.type === 'DIRECT' && conversation.otherUserId && (
          <section
            className="flex items-center justify-between gap-4 rounded-2xl border p-5"
            style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--bg-surface)', color: 'var(--accent)' }}
              >
                <Phone className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Allow calls from {conversation.name}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {callPolicy === 'NOBODY'
                    ? 'All incoming calls are turned off in Privacy Settings'
                    : callPolicy === 'EVERYONE'
                      ? 'Everyone in your workspace can currently call you'
                      : allowCallFromPeer
                        ? 'Approved — can voice & video call you'
                        : 'Blocked from ringing you until approved'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleCallPermission?.(conversation.otherUserId, !allowCallFromPeer)}
              disabled={callPolicy === 'NOBODY'}
              aria-pressed={allowCallFromPeer}
              className="relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer disabled:opacity-40"
              style={{
                background:
                  allowCallFromPeer && callPolicy !== 'NOBODY'
                    ? 'var(--accent)'
                    : 'var(--bg-surface-hover)',
              }}
            >
              <motion.span
                animate={{ x: allowCallFromPeer && callPolicy !== 'NOBODY' ? 22 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                className="absolute top-1 left-0 h-4 w-4 rounded-full bg-white shadow"
              />
            </button>
          </section>
        )}

        {/* Shared Media */}
        <section
          className="rounded-2xl border p-5"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Shared Media ({mediaMessages.length})
          </p>
          {mediaMessages.length === 0 ? (
            <p className="text-sm opacity-60">No media shared in this chat yet.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {mediaMessages.map((m) => (
                <div
                  key={m.id}
                  className="flex h-24 flex-col items-center justify-center rounded-xl p-2 text-center text-[11px] font-medium overflow-hidden"
                  style={{ background: 'var(--bg-surface)' }}
                >
                  {m.msgType === 'IMAGE' || m.kind === 'image' ? (
                    <div className="h-full w-full overflow-hidden rounded-lg">
                      <ImageMessageBubble msg={m} />
                    </div>
                  ) : m.imageUrl ? (
                    <img src={m.imageUrl} alt={m.imageTitle} className="h-full w-full rounded-lg object-cover" />
                  ) : (
                    <>
                      <span className="text-2xl mb-1">{m.gif?.emoji || '🖼️'}</span>
                      <span className="truncate w-full">{m.gif?.title || m.imageTitle}</span>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Members (only shown for group chats — obvious in 1:1 DMs) */}
        {conversation.type === 'GROUP' && (
          <section
            className="rounded-2xl border p-5"
            style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
          >
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <Users className="h-4 w-4" />
              Members ({conversation.members?.length || 0})
            </p>
            <div className="space-y-1">
              {(conversation.members || []).map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-xl px-2 py-2 hover:bg-black/5 dark:hover:bg-white/5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold"
                        style={{ background: 'var(--bg-surface-hover)', color: 'var(--text-primary)' }}
                      >
                        {m.avatar}
                      </div>
                      {m.online && (
                        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#111b21] bg-[#00a884]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{m.name}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {m.online ? 'Online' : 'Offline'}
                      </p>
                    </div>
                  </div>
                  {m.role && (
                    <span
                      className="flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase"
                      style={{
                        background: m.role === 'ADMIN' ? 'rgb(var(--accent-rgb) / 0.14)' : 'var(--bg-surface)',
                        color: m.role === 'ADMIN' ? 'var(--accent)' : 'var(--text-muted)',
                      }}
                    >
                      {m.role === 'ADMIN' && <ShieldCheck className="h-3 w-3" />}
                      {m.role}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Danger / Management Actions */}
        <section
          className="overflow-hidden rounded-2xl border p-1.5 space-y-0.5"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <button
            onClick={onClearChat}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Eraser className="h-4 w-4" />
            Clear messages
          </button>

          {conversation.type === 'DIRECT' && (
            <button
              onClick={onToggleBlock}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium hover:bg-rose-500/10 text-rose-400 cursor-pointer"
            >
              <Ban className="h-4 w-4" />
              {isBlocked ? `Unblock ${conversation.name}` : `Block ${conversation.name}`}
            </button>
          )}

          {conversation.type === 'GROUP' && (
            <button
              onClick={onExitGroup}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium hover:bg-rose-500/10 text-rose-400 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Exit group
            </button>
          )}

          <button
            onClick={onDeleteChat}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium hover:bg-rose-500/10 text-rose-400 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Delete chat
          </button>
        </section>
      </div>
    </motion.main>
  )
}

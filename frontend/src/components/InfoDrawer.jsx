import { motion } from 'framer-motion'
import {
  ChevronLeft,
  Pin,
  BellOff,
  Image as ImageIcon,
  ShieldCheck,
  Users,
  Trash2,
  LogOut,
  Ban,
  Eraser,
} from 'lucide-react'
import { WALLPAPERS } from '../data/mockData'

export default function InfoDrawer({
  conversation,
  onClose,
  onTogglePin,
  wallpaperId,
  onSelectWallpaper,
  onClearChat,
  onDeleteChat,
  onExitGroup,
  isBlocked,
  onToggleBlock,
}) {
  const mediaMessages = conversation.messages.filter(
    (m) => !m.deletedForEveryone && (m.kind === 'image' || m.kind === 'gif'),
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
        className="sticky top-0 z-20 flex h-[64px] shrink-0 items-center gap-3 border-b px-5 backdrop-blur-xl"
        style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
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

      <div className="mx-auto w-full max-w-2xl px-6 py-8 space-y-5">
        {/* Hero Profile Card */}
        <section
          className="flex flex-col items-center rounded-2xl border p-8 text-center"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="relative mb-4">
            <div
              className="flex h-28 w-28 items-center justify-center rounded-full text-3xl font-bold"
              style={{ background: 'var(--bg-surface-hover)', color: 'var(--text-primary)' }}
            >
              {conversation.avatar}
            </div>
            {conversation.online && !isBlocked && (
              <span className="online-pulse absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-[#111b21] bg-[#00a884]" />
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{conversation.name}</h1>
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
            <button
              className="flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <BellOff className="h-3.5 w-3.5" />
              Mute
            </button>
          </div>
        </section>

        {/* Quick Wallpaper */}
        <section
          className="rounded-2xl border p-5"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            <ImageIcon className="h-4 w-4" />
            Chat Wallpaper
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {WALLPAPERS.map((wp) => (
              <button
                key={wp.id}
                onClick={() => onSelectWallpaper(wp.id)}
                title={wp.name}
                className="h-12 rounded-xl border-2 transition-transform hover:scale-105 cursor-pointer"
                style={{
                  ...wp.style,
                  borderColor: wallpaperId === wp.id ? 'var(--accent)' : 'var(--border-subtle)',
                }}
              />
            ))}
          </div>
        </section>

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
                  {m.imageUrl ? (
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

        {/* Members */}
        <section
          className="rounded-2xl border p-5"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            <Users className="h-4 w-4" />
            Members ({conversation.members?.length || 0})
          </p>
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {(conversation.members || []).map((m) => (
              <div key={m.id} className="flex items-center justify-between py-2.5">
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

        {/* Danger / Management Actions */}
        <section
          className="overflow-hidden rounded-2xl border divide-y"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <button
            onClick={onClearChat}
            className="flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm font-medium hover:bg-white/5 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Eraser className="h-4 w-4" />
            Clear messages
          </button>

          {conversation.type === 'DIRECT' && (
            <button
              onClick={onToggleBlock}
              className="flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm font-medium hover:bg-rose-500/10 text-rose-400 cursor-pointer"
            >
              <Ban className="h-4 w-4" />
              {isBlocked ? `Unblock ${conversation.name}` : `Block ${conversation.name}`}
            </button>
          )}

          {conversation.type === 'GROUP' && (
            <button
              onClick={onExitGroup}
              className="flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm font-medium hover:bg-rose-500/10 text-rose-400 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Exit group
            </button>
          )}

          <button
            onClick={onDeleteChat}
            className="flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm font-medium hover:bg-rose-500/10 text-rose-400 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Delete chat
          </button>
        </section>
      </div>
    </motion.main>
  )
}

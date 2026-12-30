import { motion } from 'framer-motion'
import {
  X,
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
    <motion.aside
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
      className="flex h-full w-[300px] shrink-0 flex-col border-l backdrop-blur-2xl overflow-y-auto"
      style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
    >
      <div className="flex items-center justify-between border-b p-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <h3 className="text-sm font-bold tracking-tight">Chat Info</h3>
        <button onClick={onClose} className="rounded-xl p-1.5 hover:bg-white/10 cursor-pointer">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Hero */}
      <div className="flex flex-col items-center border-b p-6 text-center" style={{ borderColor: 'var(--border-subtle)' }}>
        <div
          className="mb-3 flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold"
          style={{ background: 'var(--bg-surface-hover)', color: 'var(--text-primary)' }}
        >
          {conversation.avatar}
        </div>
        <h4 className="text-lg font-bold tracking-tight">{conversation.name}</h4>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
          {conversation.subtitle}
        </p>

        <div className="mt-4 flex gap-2">
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={onTogglePin}
            className="flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              background: conversation.pinned ? 'rgb(var(--accent-rgb) / 0.14)' : 'var(--bg-surface)',
              borderColor: conversation.pinned ? 'var(--accent)' : 'var(--border-subtle)',
              color: conversation.pinned ? 'var(--accent)' : 'var(--text-primary)',
            }}
          >
            <Pin className="h-3.5 w-3.5" />
            {conversation.pinned ? 'Pinned' : 'Pin'}
          </motion.button>
          <button
            className="flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <BellOff className="h-3.5 w-3.5" />
            Mute
          </button>
        </div>
      </div>

      {/* Quick Wallpaper */}
      <div className="border-b p-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          <ImageIcon className="h-3.5 w-3.5" />
          Wallpaper
        </p>
        <div className="grid grid-cols-3 gap-2">
          {WALLPAPERS.map((wp) => (
            <button
              key={wp.id}
              onClick={() => onSelectWallpaper(wp.id)}
              title={wp.name}
              className="h-10 rounded-xl border-2 transition-transform hover:scale-105 cursor-pointer"
              style={{
                ...wp.style,
                borderColor: wallpaperId === wp.id ? 'var(--accent)' : 'var(--border-subtle)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Shared Media */}
      <div className="border-b p-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <p className="mb-2.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          Shared Media ({mediaMessages.length})
        </p>
        {mediaMessages.length === 0 ? (
          <p className="text-xs opacity-60">No media shared yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {mediaMessages.map((m) => (
              <div
                key={m.id}
                className="flex h-16 flex-col items-center justify-center rounded-xl p-2 text-center text-[10px] font-medium"
                style={{ background: 'var(--bg-surface)' }}
              >
                <span className="text-lg">{m.gif?.emoji || '🖼️'}</span>
                <span className="truncate w-full">{m.gif?.title || m.imageTitle}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Members */}
      <div className="border-b p-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          <Users className="h-3.5 w-3.5" />
          Members ({conversation.members?.length || 0})
        </p>
        <div className="space-y-2">
          {(conversation.members || []).map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-xl p-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative shrink-0">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold"
                    style={{ background: 'var(--bg-surface-hover)', color: 'var(--text-primary)' }}
                  >
                    {m.avatar}
                  </div>
                  {m.online && (
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#111b21] bg-[#00a884]" />
                  )}
                </div>
                <span className="truncate text-xs font-medium">{m.name}</span>
              </div>
              {m.role && (
                <span
                  className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase"
                  style={{
                    background: m.role === 'ADMIN' ? 'rgb(var(--accent-rgb) / 0.14)' : 'var(--bg-surface)',
                    color: m.role === 'ADMIN' ? 'var(--accent)' : 'var(--text-muted)',
                  }}
                >
                  {m.role === 'ADMIN' && <ShieldCheck className="h-2.5 w-2.5" />}
                  {m.role}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Chat Actions (Clear, Block, Exit Group, Delete) */}
      <div className="p-3 space-y-1">
        <button
          onClick={onClearChat}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold hover:bg-white/5 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Eraser className="h-4 w-4" />
          Clear messages
        </button>

        {conversation.type === 'DIRECT' && (
          <button
            onClick={onToggleBlock}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold hover:bg-rose-500/10 text-rose-400 cursor-pointer"
          >
            <Ban className="h-4 w-4" />
            {isBlocked ? `Unblock ${conversation.name}` : `Block ${conversation.name}`}
          </button>
        )}

        {conversation.type === 'GROUP' && (
          <button
            onClick={onExitGroup}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold hover:bg-rose-500/10 text-rose-400 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Exit group
          </button>
        )}

        <button
          onClick={onDeleteChat}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold hover:bg-rose-500/10 text-rose-400 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
          Delete chat
        </button>
      </div>
    </motion.aside>
  )
}

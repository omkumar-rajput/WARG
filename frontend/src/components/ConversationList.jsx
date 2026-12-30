import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Pin, BellOff, Sparkles } from 'lucide-react'
import ReadStatus from './ReadStatus'

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'unread', label: 'Unread' },
]

export default function ConversationList({
  conversations,
  drafts = {},
  selectedId,
  onSelect,
  search,
  onSearch,
  tab,
  onTab,
  onNewChat,
  mode = 'chats',
  isLive,
  onOpenAuth,
}) {
  const filtered = conversations
    .filter((c) => {
      if (mode === 'channels' && c.type !== 'GROUP') return false
      if (tab === 'pinned' && !c.pinned) return false
      if (tab === 'unread' && !(c.unread > 0)) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const last = c.messages[c.messages.length - 1]?.content || c.lastMessage || ''
        return c.name.toLowerCase().includes(q) || last.toLowerCase().includes(q)
      }
      return true
    })
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1
      return (b.lastMessageAt || 0) - (a.lastMessageAt || 0)
    })

  return (
    <section
      className="flex h-full w-full max-w-[330px] shrink-0 flex-col border-r backdrop-blur-xl"
      style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight flex items-center gap-2">
            {mode === 'channels' ? 'Groups' : 'Messages'}
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={{ background: 'rgb(var(--accent-rgb) / 0.16)', color: 'var(--accent)' }}
            >
              {filtered.length}
            </span>
          </h1>
        </div>

        <motion.button
          whileHover={{ scale: 1.08, rotate: 90 }}
          whileTap={{ scale: 0.92 }}
          onClick={onNewChat}
          title="New Chat or Channel"
          aria-label="New conversation"
          className="flex h-9 w-9 items-center justify-center rounded-xl accent-glow cursor-pointer"
          style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
        >
          <Plus className="h-5 w-5" strokeWidth={2.5} />
        </motion.button>
      </div>

      {/* Search */}
      <div className="px-4 pb-3">
        <div
          className="flex items-center gap-2 rounded-2xl border px-3 py-2 transition-all focus-within:border-[var(--accent)]"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search chats, messages..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
          />
        </div>
      </div>

      {/* Animated Filter Tabs */}
      <div className="flex gap-1.5 px-4 pb-3">
        {TABS.map((t) => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              onClick={() => onTab(t.id)}
              className="relative rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
              style={{ color: active ? 'var(--accent-ink)' : 'var(--text-secondary)' }}
            >
              {active && (
                <motion.div
                  layoutId="conv-tab-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-xl"
                  style={{ background: 'var(--accent)' }}
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          )
        })}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-1">
        <AnimatePresence mode="popLayout">
          {filtered.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-16 text-center px-6"
            >
              <Sparkles className="h-8 w-8 mb-2" style={{ color: 'var(--accent)' }} />
              <p className="text-sm font-semibold">No chats here yet</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Try another filter or start a fresh thread.
              </p>
            </motion.div>
          ) : (
            filtered.map((conv) => {
              const active = conv.id === selectedId
              const last = conv.messages[conv.messages.length - 1]
              const previewText = last?.deletedForEveryone
                ? '🚫 This message was deleted'
                : last?.kind === 'voice'
                  ? `🎤 Voice note (${last.duration})`
                  : last?.kind === 'image'
                    ? `🖼️ ${last.imageTitle}`
                    : last?.kind === 'gif'
                      ? `GIF • ${last.gif?.title}`
                      : last?.content || conv.lastMessage || 'No messages yet'
              const previewTime = last?.time || conv.lastMessageTime || ''
              const isLastFromMe = last ? last.senderId === 'me' && !last.deletedForEveryone : Boolean(conv.lastMessageIsMe)
              const lastStatus = last?.status || conv.lastMessageStatus || 'delivered'
              return (
                <motion.button
                  key={conv.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onSelect(conv.id)}
                  className="group relative flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors cursor-pointer"
                  style={{
                    background: active ? 'rgb(var(--accent-rgb) / 0.12)' : 'transparent',
                    border: active ? '1px solid rgb(var(--accent-rgb) / 0.35)' : '1px solid transparent',
                  }}
                >
                  {/* Avatar + presence */}
                  <div className="relative shrink-0">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${conv.grad} text-sm font-extrabold text-[#09090b] shadow-lg overflow-hidden`}
                    >
                      {conv.photoUrl ? (
                        <img src={conv.photoUrl} alt={conv.name} className="h-full w-full object-cover" />
                      ) : (
                        conv.avatar
                      )}
                    </div>
                    {conv.online && (
                      <span className="online-pulse absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#0e0e12] bg-emerald-400" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1 truncate text-sm font-bold">
                        {conv.name ? conv.name.charAt(0).toUpperCase() + conv.name.slice(1) : ''}
                        {conv.pinned && (
                          <Pin className="h-3 w-3 shrink-0 opacity-50" />
                        )}
                        {(conv.mutedUntil === 'always' ||
                          (typeof conv.mutedUntil === 'number' && conv.mutedUntil > Date.now())) && (
                          <BellOff className="h-3 w-3 shrink-0 opacity-50" title="Muted" />
                        )}
                      </span>
                      <span className="shrink-0 font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {previewTime}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="truncate text-xs" style={{ color: conv.typingUsers?.length ? 'var(--accent)' : 'var(--text-secondary)' }}>
                        {!active && drafts[conv.id]?.trim() ? (
                          <span className="truncate">
                            <span className="font-semibold" style={{ color: 'var(--accent)' }}>Draft: </span>
                            {drafts[conv.id]}
                          </span>
                        ) : conv.typingUsers?.length ? (
                          <span className="font-semibold">
                            {conv.typingUsers[0]} is typing...
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 truncate">
                            {isLastFromMe && <ReadStatus status={lastStatus} size={16} />}
                            <span className="truncate">{previewText}</span>
                          </span>
                        )}
                      </p>

                      {conv.unread > 0 && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold"
                          style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
                        >
                          {conv.unread}
                        </motion.span>
                      )}
                    </div>
                  </div>
                </motion.button>
              )
            })
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}

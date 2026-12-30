import { motion } from 'framer-motion'
import { Star, Bell, ShieldCheck, MessageSquare, Image as ImageIcon } from 'lucide-react'
import { CONTACTS, INITIAL_NOTIFICATIONS } from '../data/mockData'

export function ContactsView({ onStartChat }) {
  return (
    <main className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-extrabold tracking-tight mb-1">Workspace Contacts</h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
          Everyone inside your isolated organization workspace.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {CONTACTS.map((c) => (
            <motion.div
              key={c.id}
              whileHover={{ y: -2 }}
              className="flex items-center justify-between rounded-3xl border p-4"
              style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${c.grad} text-sm font-extrabold text-[#09090b]`}>
                    {c.avatar}
                  </div>
                  {c.online && (
                    <span className="online-pulse absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0e0e12] bg-emerald-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-sm">{c.name}</p>
                  <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>{c.status}</p>
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.92 }}
                onClick={() => onStartChat(c)}
                className="flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer"
                style={{ background: 'rgb(var(--accent-rgb) / 0.16)', color: 'var(--accent)' }}
                title="Message"
              >
                <MessageSquare className="h-4 w-4" />
              </motion.button>
            </motion.div>
          ))}
        </div>
      </div>
    </main>
  )
}

export function StarredView({ conversations }) {
  const starred = conversations.flatMap((c) =>
    c.messages.filter((m) => m.starred).map((m) => ({ ...m, chatName: c.name })),
  )
  return (
    <main className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2 mb-1">
          <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
          Starred Messages
        </h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
          Important notes, solutions, and announcements you saved.
        </p>
        <div className="space-y-3">
          {starred.map((m) => (
            <div key={m.id} className="rounded-3xl border p-4" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center justify-between text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>
                <span className="font-bold" style={{ color: 'var(--accent)' }}>{m.senderName} • #{m.chatName}</span>
                <span className="font-mono">{m.time}</span>
              </div>
              <p className="text-sm leading-relaxed">{m.content}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}

export function MediaVaultView({ conversations }) {
  const media = conversations.flatMap((c) =>
    c.messages.filter((m) => m.kind === 'image' || m.kind === 'gif').map((m) => ({ ...m, chatName: c.name })),
  )
  return (
    <main className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2 mb-1">
          <ImageIcon className="h-6 w-6" style={{ color: 'var(--accent)' }} />
          Media Vault
        </h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
          Photos, diagrams, and GIFs shared across your workspace.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {media.map((m) => (
            <motion.div
              key={m.id}
              whileHover={{ scale: 1.03, y: -3 }}
              className={`flex h-40 flex-col items-center justify-center rounded-3xl bg-gradient-to-br ${m.gif?.gradient || m.imageGrad || 'from-cyan-500/30 to-violet-500/30'} p-4 text-center shadow-lg`}
            >
              <span className="text-4xl mb-2">{m.gif?.emoji || '🖼️'}</span>
              <p className="text-sm font-extrabold">{m.gif?.title || m.imageTitle}</p>
              <p className="text-[11px] opacity-75">#{m.chatName}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </main>
  )
}

export function NotificationsView() {
  return (
    <main className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2 mb-6">
          <Bell className="h-6 w-6" style={{ color: 'var(--accent)' }} />
          Activity Feed
        </h1>
        <div className="space-y-2.5">
          {INITIAL_NOTIFICATIONS.map((n) => (
            <div
              key={n.id}
              className="flex items-center justify-between rounded-3xl border p-4"
              style={{
                background: 'var(--bg-pane)',
                borderColor: n.unread ? 'rgb(var(--accent-rgb) / 0.4)' : 'var(--border-subtle)',
              }}
            >
              <div>
                <p className="text-sm font-bold">{n.title}</p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{n.detail}</p>
              </div>
              <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>{n.time}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}

export function ProfileView({ user, isLive }) {
  return (
    <main className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-3xl border p-8 text-center" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
          <div className={`mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br ${user.avatarGrad || 'from-lime-400 to-emerald-500'} text-3xl font-extrabold text-[#09090b] shadow-2xl`}>
            {user.avatar}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">{user.displayName}</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{user.email}</p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold"
              style={{ background: 'rgb(var(--accent-rgb) / 0.16)', color: 'var(--accent)' }}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {user.role}
            </span>
            <span className="rounded-full border px-3 py-1 text-xs font-semibold" style={{ borderColor: 'var(--border-subtle)' }}>
              {user.orgName || user.orgSlug}
            </span>
          </div>
          <p className="mx-auto mt-5 max-w-md text-sm" style={{ color: 'var(--text-secondary)' }}>
            {user.bio || 'Connected to JAWAIS distributed real-time messaging.'}
          </p>
          <p className="mt-6 font-mono text-[11px]" style={{ color: isLive ? '#34d399' : 'var(--text-muted)' }}>
            {isLive ? '● Connected to Spring Boot + Nginx + Redis Pub/Sub' : '● Demo Mode — click backend badge to sign in live'}
          </p>
        </div>
      </div>
    </main>
  )
}

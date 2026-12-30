import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Star, Bell, ShieldCheck, MessageSquare, Image as ImageIcon, Camera, Check, Search } from 'lucide-react'
import { CONTACTS, INITIAL_NOTIFICATIONS } from '../data/mockData'

export function ContactsView({ onStartChat }) {
  const [query, setQuery] = useState('')
  const filtered = CONTACTS.filter((c) => {
    if (!query.trim()) return true
    const q = query.toLowerCase()
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q) ||
      c.status.toLowerCase().includes(q)
    )
  })

  return (
    <main className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight mb-1">Workspace Contacts</h1>
        <p className="text-sm mb-5" style={{ color: 'var(--text-secondary)' }}>
          Everyone inside your isolated organization workspace.
        </p>

        {/* Search Bar */}
        <div
          className="mb-5 flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 focus-within:border-[var(--accent)]"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search contacts by name, email, or role..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
          />
        </div>

        {/* Single-line list */}
        <div
          className="overflow-hidden rounded-2xl border divide-y"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          {filtered.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No contacts match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filtered.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative shrink-0">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold"
                      style={{ background: 'var(--bg-surface-hover)', color: 'var(--text-primary)' }}
                    >
                      {c.avatar}
                    </div>
                    {c.online && (
                      <span className="online-pulse absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-[#111b21] bg-[#00a884]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold text-sm">{c.name}</p>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase"
                        style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}
                      >
                        {c.role}
                      </span>
                    </div>
                    <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                      {c.status}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onStartChat(c)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl cursor-pointer hover:opacity-85"
                  style={{ background: 'rgb(var(--accent-rgb) / 0.14)', color: 'var(--accent)' }}
                  title={`Message ${c.name}`}
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  )
}

export function StarredView({ conversations }) {
  const starred = conversations.flatMap((c) =>
    c.messages.filter((m) => m.starred && !m.deletedForEveryone).map((m) => ({ ...m, chatName: c.name })),
  )
  return (
    <main className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 mb-1">
          <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
          Starred Messages
        </h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
          Important notes, solutions, and announcements you saved.
        </p>
        <div className="space-y-3">
          {starred.map((m) => (
            <div key={m.id} className="rounded-2xl border p-4" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center justify-between text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>
                <span className="font-semibold" style={{ color: 'var(--accent)' }}>{m.senderName} • #{m.chatName}</span>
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
    c.messages
      .filter((m) => !m.deletedForEveryone && (m.kind === 'image' || m.kind === 'gif'))
      .map((m) => ({ ...m, chatName: c.name })),
  )
  return (
    <main className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 mb-1">
          <ImageIcon className="h-5 w-5" style={{ color: 'var(--accent)' }} />
          Media Vault
        </h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
          Photos, diagrams, and GIFs shared across your workspace.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {media.map((m) => (
            <div
              key={m.id}
              className="flex h-36 flex-col items-center justify-center rounded-2xl border p-4 text-center"
              style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
            >
              {m.imageUrl ? (
                <img src={m.imageUrl} alt={m.imageTitle} className="h-24 w-full rounded-xl object-cover mb-2" />
              ) : (
                <span className="text-3xl mb-1">{m.gif?.emoji || '🖼️'}</span>
              )}
              <p className="text-xs font-semibold truncate w-full">{m.gif?.title || m.imageTitle}</p>
              <p className="text-[11px] opacity-60">#{m.chatName}</p>
            </div>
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
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 mb-6">
          <Bell className="h-5 w-5" style={{ color: 'var(--accent)' }} />
          Activity Feed
        </h1>
        <div className="space-y-2.5">
          {INITIAL_NOTIFICATIONS.map((n) => (
            <div
              key={n.id}
              className="flex items-center justify-between rounded-2xl border p-4"
              style={{
                background: 'var(--bg-pane)',
                borderColor: n.unread ? 'rgb(var(--accent-rgb) / 0.35)' : 'var(--border-subtle)',
              }}
            >
              <div>
                <p className="text-sm font-semibold">{n.title}</p>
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

export function ProfileView({ user, isLive, onUpdateProfile }) {
  const [name, setName] = useState(user.displayName)
  const [bio, setBio] = useState(user.bio || '')
  const [statusText, setStatusText] = useState(user.statusText || 'Available')
  const [photoUrl, setPhotoUrl] = useState(user.photoUrl || null)
  const [saved, setSaved] = useState(false)
  const fileRef = useRef(null)

  function handlePhoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setPhotoUrl(reader.result)
    reader.readAsDataURL(file)
  }

  function handleSave(e) {
    e.preventDefault()
    onUpdateProfile({
      displayName: name.trim() || user.displayName,
      avatar: (name.trim() || user.displayName).slice(0, 2).toUpperCase(),
      bio: bio.trim(),
      statusText: statusText.trim(),
      photoUrl,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 1800)
  }

  return (
    <main className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-xl">
        <h1 className="text-2xl font-bold tracking-tight mb-5">Edit Profile</h1>
        <form
          onSubmit={handleSave}
          className="rounded-2xl border p-6 space-y-5"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          {/* Photo upload */}
          <div className="flex flex-col items-center">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
            <div className="relative">
              <div
                className="flex h-24 w-24 items-center justify-center rounded-full text-2xl font-bold overflow-hidden"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                {photoUrl ? (
                  <img src={photoUrl} alt={name} className="h-full w-full object-cover" />
                ) : (
                  (name || 'OK').slice(0, 2).toUpperCase()
                )}
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Upload photo"
                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#111b21] cursor-pointer"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{ background: 'rgb(var(--accent-rgb) / 0.14)', color: 'var(--accent)' }}
              >
                <ShieldCheck className="h-3 w-3" />
                {user.role}
              </span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {user.email}
              </span>
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Display Name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                About / Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Status
              </label>
              <input
                value={statusText}
                onChange={(e) => setStatusText(e.target.value)}
                placeholder="Available, In class, Busy..."
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="font-mono text-[11px]" style={{ color: isLive ? '#00a884' : 'var(--text-muted)' }}>
              {isLive ? '● Live cluster connected' : '● Demo mode'}
            </span>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.96 }}
              className="flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              {saved ? (
                <>
                  <Check className="h-4 w-4" />
                  Saved
                </>
              ) : (
                'Save changes'
              )}
            </motion.button>
          </div>
        </form>
      </div>
    </main>
  )
}

import { useState, useEffect } from 'react'
import { ShieldCheck, Copy, RefreshCw, Trash2, Megaphone, Check, Users } from 'lucide-react'
import { api } from '../lib/api'

export default function AdminView({ user, contacts, conversations, onRefresh }) {
  const [workspace, setWorkspace] = useState(null)
  const [copied, setCopied] = useState(false)
  const [rotating, setRotating] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.adminWorkspace().then(setWorkspace).catch((e) => setError(e.message))
  }, [])

  async function handleCopy() {
    if (!workspace?.inviteCode) return
    await navigator.clipboard.writeText(workspace.inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  async function handleRotate() {
    setRotating(true)
    setError('')
    try {
      const res = await api.adminRotateInvite()
      setWorkspace((prev) => ({ ...prev, inviteCode: res.inviteCode }))
    } catch (e) {
      setError(e.message)
    } finally {
      setRotating(false)
    }
  }

  async function handleRoleChange(targetId, role) {
    setError('')
    try {
      await api.adminUpdateRole(targetId, role)
      await onRefresh()
    } catch (e) {
      setError(e.message)
    }
  }

  async function handleRemove(targetId) {
    setError('')
    try {
      await api.adminRemoveMember(targetId)
      setWorkspace((prev) =>
        prev ? { ...prev, memberCount: Math.max(1, (prev.memberCount || 1) - 1) } : prev,
      )
      await onRefresh()
    } catch (e) {
      setError(e.message)
    }
  }

  async function handleToggleAnnouncement(convId, nextReadOnly) {
    setError('')
    try {
      await api.adminToggleAnnouncement(convId, nextReadOnly)
      await onRefresh()
    } catch (e) {
      setError(e.message)
    }
  }

  const groupConvs = conversations.filter((c) => c.type === 'GROUP')

  return (
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-8" style={{ paddingTop: 'max(1.25rem, env(safe-area-inset-top))' }}>
      <div className="mx-auto max-w-3xl space-y-5 sm:space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6" style={{ color: 'var(--accent)' }} />
            Workspace Admin Console
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Manage invites, member roles, and announcement channels for{' '}
            <strong>{workspace?.name || user.orgSlug}</strong>.
          </p>
        </header>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-400">
            {error}
          </div>
        )}

        {/* Workspace Invite Code */}
        <section
          className="rounded-2xl border p-5"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
            Workspace Invite Code
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-2xl font-bold tracking-[0.22em]" style={{ color: 'var(--accent)' }}>
                {workspace?.inviteCode || '••••••••'}
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Workspace ID: <code className="font-mono">{workspace?.slug || user.orgSlug}</code> •{' '}
                {workspace?.memberCount ?? contacts.length + 1} members
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                {copied ? <Check className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                onClick={handleRotate}
                disabled={rotating}
                className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${rotating ? 'animate-spin' : ''}`} />
                Rotate
              </button>
            </div>
          </div>
        </section>

        {/* Member Management */}
        <section
          className="rounded-2xl border p-5"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            <Users className="h-4 w-4" />
            Members ({contacts.length + 1})
          </p>
          <div className="space-y-1.5">
            {/* Current admin row */}
            <div className="flex items-center justify-between rounded-xl px-3 py-2.5" style={{ background: 'var(--bg-surface)' }}>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{user.displayName} (You)</p>
                <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user.email}</p>
              </div>
              <span
                className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase"
                style={{ background: 'rgb(var(--accent-rgb) / 0.16)', color: 'var(--accent)' }}
              >
                ADMIN
              </span>
            </div>

            {contacts.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-black/5 dark:hover:bg-white/5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{c.name}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{c.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={c.role || 'MEMBER'}
                    onChange={(e) => handleRoleChange(c.id, e.target.value)}
                    className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none cursor-pointer"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="MODERATOR">MODERATOR</option>
                    <option value="MEMBER">MEMBER</option>
                  </select>
                  <button
                    onClick={() => handleRemove(c.id)}
                    title={`Remove ${c.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Announcement-Only Group Channels */}
        <section
          className="rounded-2xl border p-5"
          style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
        >
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            <Megaphone className="h-4 w-4" />
            Announcement Channels
          </p>
          {groupConvs.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              No group channels yet. Create a group with + to configure posting rules.
            </p>
          ) : (
            <div className="space-y-2">
              {groupConvs.map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5"
                  style={{ background: 'var(--bg-surface)' }}
                >
                  <div>
                    <p className="text-sm font-semibold">{g.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {g.readOnly ? 'Only Admins & Moderators can post' : 'All members can post'}
                    </p>
                  </div>
                  <button
                    onClick={() => handleToggleAnnouncement(g.id, !g.readOnly)}
                    className="rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      background: g.readOnly ? 'rgb(var(--accent-rgb) / 0.16)' : 'transparent',
                      borderColor: g.readOnly ? 'var(--accent)' : 'var(--border-subtle)',
                      color: g.readOnly ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    {g.readOnly ? 'Announcement Only' : 'Open Chat'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

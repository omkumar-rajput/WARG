import { useState } from 'react'
import { motion } from 'framer-motion'
import { X, Zap, Server } from 'lucide-react'
import { api, saveToken } from '../lib/api'

export default function AuthModal({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [orgSlug, setOrgSlug] = useState('apex-jee')
  const [orgName, setOrgName] = useState('Apex JEE Coaching')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('om@apex.edu')
  const [password, setPassword] = useState('Password123')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'org') {
        await api.createOrg(orgName, orgSlug)
        setMode('register')
        setLoading(false)
        return
      }
      const res =
        mode === 'register'
          ? await api.register({ organizationSlug: orgSlug, displayName, email, password })
          : await api.login({ organizationSlug: orgSlug, email, password })

      saveToken(res.accessToken)
      onAuthenticated(res.user, orgSlug, res.accessToken)
      onClose()
    } catch (err) {
      setError(err.message || 'Could not reach backend on :8088')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border p-6 shadow-2xl backdrop-blur-2xl"
        style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-2xl accent-glow"
              style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
            >
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight">Connect Live Backend</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Spring Boot 3 • Nginx (:8088) • JWT • Redis Pub/Sub
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-xl p-1.5 hover:bg-white/10 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex gap-1 rounded-2xl p-1" style={{ background: 'var(--bg-surface)' }}>
          {[
            { id: 'login', label: 'Sign In' },
            { id: 'register', label: 'Register' },
            { id: 'org', label: 'New Org' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id)
                setError('')
              }}
              className="relative flex-1 rounded-xl py-2 text-xs font-bold cursor-pointer"
              style={{ color: mode === t.id ? 'var(--accent-ink)' : 'var(--text-secondary)' }}
            >
              {mode === t.id && (
                <motion.div
                  layoutId="auth-mode-pill"
                  className="absolute inset-0 rounded-xl"
                  style={{ background: 'var(--accent)' }}
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'org' && (
            <input
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Organization name (e.g. Apex JEE Coaching)"
              className="w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            />
          )}

          <input
            required
            value={orgSlug}
            onChange={(e) => setOrgSlug(e.target.value)}
            placeholder="Organization slug (e.g. apex-jee)"
            className="w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          />

          {mode === 'register' && (
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Display name"
              className="w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            />
          )}

          {mode !== 'org' && (
            <>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 8 chars)"
                className="w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </>
          )}

          {error && (
            <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400">
              {error}
            </p>
          )}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            disabled={loading}
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold accent-glow cursor-pointer disabled:opacity-60"
            style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
          >
            <Zap className="h-4 w-4" />
            {loading
              ? 'Connecting...'
              : mode === 'login'
                ? 'Sign In & Go Live'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Create Workspace'}
          </motion.button>
        </form>
      </motion.div>
    </motion.div>
  )
}

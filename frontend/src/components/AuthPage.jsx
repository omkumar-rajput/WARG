import { useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Lock, ArrowRight, Building2 } from 'lucide-react'
import { api, saveToken } from '../lib/api'

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('register') // 'register' | 'login' | 'org'
  const [orgSlug, setOrgSlug] = useState('apex-jee')
  const [orgName, setOrgName] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)

    try {
      const slug = orgSlug.trim().toLowerCase()
      if (mode === 'org') {
        await api.createOrg(orgName.trim(), slug)
        setNotice(`Workspace "${orgName.trim()}" created! Now create your admin account.`)
        setMode('register')
        return
      }

      const res =
        mode === 'register'
          ? await api.register({
              organizationSlug: slug,
              displayName: displayName.trim(),
              email: email.trim().toLowerCase(),
              password,
            })
          : await api.login({
              organizationSlug: slug,
              email: email.trim().toLowerCase(),
              password,
            })

      saveToken(res.accessToken)
      localStorage.setItem('jawais_org_slug', slug)
      onAuthenticated(res.user, slug, res.accessToken)
    } catch (err) {
      setError(err.message || 'Could not complete request. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="flex min-h-screen w-screen items-center justify-center p-4"
      style={{ background: 'var(--bg-app)', color: 'var(--text-primary)' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="w-full max-w-md rounded-3xl border p-7 sm:p-8 shadow-2xl"
        style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
      >
        {/* Brand */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div
            className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-extrabold shadow-md"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            J
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">JAWAIS</h1>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {mode === 'register' && 'Create your account to join your private workspace.'}
            {mode === 'login' && 'Welcome back — sign in to continue chatting.'}
            {mode === 'org' && 'Create a new private workspace for your team or institute.'}
          </p>
        </div>

        {/* Mode tabs */}
        <div className="mb-5 flex gap-1 rounded-2xl p-1" style={{ background: 'var(--bg-surface)' }}>
          {[
            { id: 'register', label: 'Register' },
            { id: 'login', label: 'Sign In' },
            { id: 'org', label: 'New Org' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id)
                setError('')
                setNotice('')
              }}
              className="flex-1 rounded-xl py-2 text-xs font-semibold transition-colors cursor-pointer"
              style={{
                background: mode === t.id ? 'var(--accent)' : 'transparent',
                color: mode === t.id ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'org' && (
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Workspace name
              </label>
              <input
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g. Apex JEE Coaching"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Workspace ID (slug)
            </label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 opacity-50" />
              <input
                required
                value={orgSlug}
                onChange={(e) => setOrgSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="e.g. apex-jee"
                className="w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Full name
              </label>
              <input
                required
                value={displayName}
                onChange={(e) => {
                  const v = e.target.value
                  setDisplayName(v ? v.charAt(0).toUpperCase() + v.slice(1) : '')
                }}
                placeholder="Enter your name"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          )}

          {mode !== 'org' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Email address
                </label>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Password
                </label>
                <div className="relative">
                  <input
                    required
                    minLength={8}
                    type={showPw ? 'text' : 'password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border pl-3.5 pr-10 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-3 top-2.5 opacity-60 hover:opacity-100 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </>
          )}

          {notice && (
            <p className="rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-xs font-medium text-emerald-400">
              {notice}
            </p>
          )}

          {error && (
            <p className="rounded-xl bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold cursor-pointer disabled:opacity-60"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            <span>
              {loading
                ? 'Please wait...'
                : mode === 'register'
                  ? 'Create Account'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Workspace'}
            </span>
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          <Lock className="h-3 w-3" />
          <span>One unique account per email • Private workspace isolation</span>
        </div>
      </motion.div>
    </div>
  )
}

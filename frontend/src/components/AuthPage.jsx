import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Eye,
  EyeOff,
  Lock,
  ArrowRight,
  Building2,
  Zap,
  ShieldCheck,
  Users,
  Activity,
  MailCheck,
  ChevronLeft,
} from 'lucide-react'
import { api, saveToken } from '../lib/api'

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Private Workspaces',
    desc: 'Every institute or company gets strictly isolated users, groups, and messages.',
  },
  {
    icon: Zap,
    title: 'Real-Time Messaging',
    desc: 'Persistent WebSockets routed smoothly across horizontally scaled server nodes.',
  },
  {
    icon: Activity,
    title: 'Live Presence & Fast History',
    desc: 'Instant online status via Redis heartbeats and fast cursor-paginated chat scroll.',
  },
  {
    icon: Users,
    title: 'Verified One-Account Access',
    desc: 'Email OTP verification and unique account rules keep every member verified.',
  },
]

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('register') // 'register' | 'login' | 'org'
  const [otpStep, setOtpStep] = useState(false)
  const [orgSlug, setOrgSlug] = useState('apex-jee')
  const [orgName, setOrgName] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [devOtpHint, setDevOtpHint] = useState('')
  const [resendTimer, setResendTimer] = useState(0)
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (resendTimer <= 0) return
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendTimer])

  async function requestOtp() {
    setError('')
    setNotice('')
    setLoading(true)
    try {
      const slug = orgSlug.trim().toLowerCase()
      const res = await api.sendOtp({
        organizationSlug: slug,
        email: email.trim().toLowerCase(),
      })
      setOtpStep(true)
      setResendTimer(30)
      setDevOtpHint(res?.devOtp || '')
      setNotice(`We sent a 6-digit verification code to ${email.trim().toLowerCase()}.`)
    } catch (err) {
      setError(err.message || 'Could not send verification code.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')

    const slug = orgSlug.trim().toLowerCase()

    if (mode === 'org') {
      setLoading(true)
      try {
        await api.createOrg(orgName.trim(), slug)
        setNotice(`Workspace "${orgName.trim()}" created! Now register your admin account.`)
        setMode('register')
        setOtpStep(false)
      } catch (err) {
        setError(err.message || 'Could not create workspace.')
      } finally {
        setLoading(false)
      }
      return
    }

    if (mode === 'register' && !otpStep) {
      await requestOtp()
      return
    }

    setLoading(true)
    try {
      const res =
        mode === 'register'
          ? await api.register({
              organizationSlug: slug,
              displayName: displayName.trim(),
              email: email.trim().toLowerCase(),
              password,
              otp: otp.trim(),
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

  function switchMode(next) {
    setMode(next)
    setOtpStep(false)
    setOtp('')
    setDevOtpHint('')
    setError('')
    setNotice('')
  }

  return (
    <div
      className="flex min-h-screen w-screen items-center justify-center p-5 sm:p-8"
      style={{ background: 'var(--bg-app)', color: 'var(--text-primary)' }}
    >
      <div className="mx-auto grid w-full max-w-5xl items-center gap-10 lg:grid-cols-12">
        {/* Left column: Calm, sober product overview using the empty space cleanly */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="lg:col-span-7 space-y-6"
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-extrabold shadow-sm"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              J
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight block leading-none">JAWAIS</span>
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Private Real-Time Workspace Chat
              </span>
            </div>
          </div>

          <div className="space-y-2.5 max-w-xl">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Simple, fast messaging built for your team or institute.
            </h1>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Create a dedicated workspace where students, teachers, or colleagues chat privately in real time — no clutter, no cross-organization noise.
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border p-4 transition-colors"
                style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
              >
                <div
                  className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ background: 'rgb(var(--accent-rgb) / 0.12)', color: 'var(--accent)' }}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h2 className="text-sm font-bold">{title}</h2>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {desc}
                </p>
              </div>
            ))}
          </div>

          <p className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Java 21 · Spring Boot 3 · WebSockets · Redis Pub/Sub · PostgreSQL · Nginx
          </p>
        </motion.section>

        {/* Right column: Clean Auth Card */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06, ease: 'easeOut' }}
          className="lg:col-span-5"
        >
          <div
            className="w-full rounded-3xl border p-6 sm:p-7 shadow-xl"
            style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
          >
            {/* Tabs */}
            <div className="mb-5 flex gap-1 rounded-2xl p-1" style={{ background: 'var(--bg-surface)' }}>
              {[
                { id: 'register', label: 'Register' },
                { id: 'login', label: 'Sign In' },
                { id: 'org', label: 'New Org' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchMode(t.id)}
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
              <AnimatePresence mode="wait">
                {mode === 'register' && otpStep ? (
                  <motion.div
                    key="otp-step"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    className="space-y-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep(false)
                        setOtp('')
                        setError('')
                      }}
                      className="flex items-center gap-1 text-xs font-semibold cursor-pointer"
                      style={{ color: 'var(--accent)' }}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Edit details
                    </button>

                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{ background: 'rgb(var(--accent-rgb) / 0.14)', color: 'var(--accent)' }}
                      >
                        <MailCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold">Verify your email</h3>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Enter the 6-digit code sent to {email}
                        </p>
                      </div>
                    </div>

                    <input
                      required
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="w-full rounded-xl border px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.45em] outline-none focus:border-[var(--accent)]"
                      style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                    />

                    {devOtpHint && (
                      <div
                        className="rounded-xl border px-3.5 py-2 text-[11px]"
                        style={{ background: 'rgb(var(--accent-rgb) / 0.08)', borderColor: 'rgb(var(--accent-rgb) / 0.28)' }}
                      >
                        Local test OTP: <strong className="font-mono tracking-wider">{devOtpHint}</strong>{' '}
                        <span className="opacity-70">(SMTP not configured in dev)</span>
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={resendTimer > 0 || loading}
                        onClick={requestOtp}
                        className="text-xs font-semibold cursor-pointer disabled:opacity-50"
                        style={{ color: 'var(--accent)' }}
                      >
                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-3.5"
                  >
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
                  </motion.div>
                )}
              </AnimatePresence>

              {notice && (
                <p className="rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-500">
                  {notice}
                </p>
              )}

              {error && (
                <p className="rounded-xl bg-rose-500/15 px-3.5 py-2 text-xs font-medium text-rose-400">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || (mode === 'register' && otpStep && otp.length !== 6)}
                className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold cursor-pointer disabled:opacity-55"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                <span>
                  {loading
                    ? 'Please wait...'
                    : mode === 'register'
                      ? otpStep
                        ? 'Verify & Create Account'
                        : 'Send Verification OTP'
                      : mode === 'login'
                        ? 'Sign In'
                        : 'Create Workspace'}
                </span>
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <Lock className="h-3 w-3" />
              <span>One unique account per email • Verified via OTP</span>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  )
}

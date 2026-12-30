import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, ArrowRight, MailCheck, ChevronLeft, Lock } from 'lucide-react'
import { api, saveToken } from '../lib/api'

function WargCrest({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <polygon
        points="32,3 59,18.5 59,45.5 32,61 5,45.5 5,18.5"
        stroke="#c9a96e"
        strokeWidth="1.6"
        fill="rgba(201,169,110,0.06)"
      />
      <polygon
        points="32,9 53,21 53,43 32,55 11,43 11,21"
        stroke="rgba(201,169,110,0.32)"
        strokeWidth="1"
      />
      <path
        d="M17 22L24.5 43L32 27L39.5 43L47 22"
        stroke="#e6d3ad"
        strokeWidth="2.6"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  )
}

function AstrolabeRings() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-45">
      <motion.svg
        viewBox="0 0 600 600"
        className="h-[720px] w-[720px] shrink-0"
        animate={{ rotate: 360 }}
        transition={{ duration: 140, repeat: Infinity, ease: 'linear' }}
      >
        <circle cx="300" cy="300" r="270" stroke="rgba(201,169,110,0.16)" strokeWidth="1" fill="none" strokeDasharray="6 10" />
        <circle cx="300" cy="300" r="228" stroke="rgba(201,169,110,0.12)" strokeWidth="1" fill="none" />
        <circle cx="300" cy="300" r="180" stroke="rgba(201,169,110,0.18)" strokeWidth="1.2" fill="none" strokeDasharray="2 8" />
        <line x1="300" y1="18" x2="300" y2="582" stroke="rgba(201,169,110,0.06)" strokeWidth="1" />
        <line x1="18" y1="300" x2="582" y2="300" stroke="rgba(201,169,110,0.06)" strokeWidth="1" />
        <circle cx="300" cy="72" r="3" fill="#c9a96e" opacity="0.6" />
        <circle cx="528" cy="300" r="2.5" fill="#c9a96e" opacity="0.4" />
        <circle cx="120" cy="300" r="2" fill="#e6d3ad" opacity="0.35" />
      </motion.svg>
      <motion.svg
        viewBox="0 0 600 600"
        className="absolute h-[520px] w-[520px] shrink-0"
        animate={{ rotate: -360 }}
        transition={{ duration: 95, repeat: Infinity, ease: 'linear' }}
      >
        <circle cx="300" cy="300" r="210" stroke="rgba(201,169,110,0.15)" strokeWidth="1" fill="none" strokeDasharray="18 24" />
        <circle cx="300" cy="300" r="130" stroke="rgba(230,211,173,0.1)" strokeWidth="1" fill="none" />
        <polygon
          points="300,98 310,120 290,120"
          fill="rgba(201,169,110,0.35)"
        />
      </motion.svg>
    </div>
  )
}

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('register') // 'register' | 'login' | 'org' | 'reset'
  const [otpStep, setOtpStep] = useState(false)
  const [orgSlug, setOrgSlug] = useState('')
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
      const payload = {
        organizationSlug: slug,
        email: email.trim().toLowerCase(),
      }
      const res =
        mode === 'org'
          ? await api.sendOrgOtp(payload)
          : mode === 'reset'
            ? await api.sendResetOtp(payload)
            : await api.sendOtp(payload)
      setOtpStep(true)
      setResendTimer(30)
      setDevOtpHint(res?.devOtp || '')
      setNotice(
        mode === 'reset'
          ? `Reset code sent to ${email.trim().toLowerCase()}.`
          : `Verification code sent to ${email.trim().toLowerCase()}.`
      )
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

    if ((mode === 'register' || mode === 'org' || mode === 'reset') && !otpStep) {
      await requestOtp()
      return
    }

    setLoading(true)
    try {
      const res =
        mode === 'org'
          ? await api.foundWorkspace({
              organizationName: orgName.trim(),
              organizationSlug: slug,
              displayName: displayName.trim(),
              email: email.trim().toLowerCase(),
              password,
              otp: otp.trim(),
            })
          : mode === 'register'
            ? await api.register({
                organizationSlug: slug,
                displayName: displayName.trim(),
                email: email.trim().toLowerCase(),
                password,
                otp: otp.trim(),
              })
            : mode === 'reset'
              ? await api.resetPassword({
                  organizationSlug: slug,
                  email: email.trim().toLowerCase(),
                  otp: otp.trim(),
                  newPassword: password,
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
      setError(err.message || 'Authentication failed. Please check your details.')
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
      className="grid min-h-screen w-screen lg:grid-cols-12"
      style={{
        background: '#090a0d',
        color: '#f3efe6',
      }}
    >
      {/* Left Architectural Canvas — Obsidian, Steel Astrolabe & Brushed Gold */}
      <section
        className="relative hidden lg:col-span-7 lg:flex flex-col justify-between overflow-hidden border-r p-12 xl:p-16"
        style={{
          borderColor: 'rgba(201,169,110,0.14)',
          background:
            'radial-gradient(ellipse 80% 60% at 22% 18%, rgba(201,169,110,0.11) 0%, transparent 60%), radial-gradient(ellipse 70% 65% at 85% 85%, rgba(62,86,118,0.16) 0%, transparent 62%), #090a0d',
        }}
      >
        <AstrolabeRings />

        {/* Wordmark */}
        <div className="relative z-10 flex items-center gap-3.5">
          <WargCrest className="h-11 w-11" />
          <div>
            <span
              className="block text-2xl font-bold tracking-[0.28em] text-[#f3efe6]"
              style={{ fontFamily: "'Cinzel', Georgia, serif" }}
            >
              WARG
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-[0.3em] text-[#9b9384]">
              Private Messaging Network
            </span>
          </div>
        </div>

        {/* Editorial Headline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="relative z-10 max-w-xl space-y-5"
        >
          <div className="h-px w-16 bg-gradient-to-r from-[#c9a96e] to-transparent" />
          <h1
            className="text-4xl xl:text-[52px] font-semibold leading-[1.12] tracking-wide text-[#f3efe6]"
            style={{ fontFamily: "'Cinzel', Georgia, serif" }}
          >
            Every message,
            <br />
            <span className="text-[#c9a96e]">instant &amp; sovereign.</span>
          </h1>
          <p className="max-w-md text-sm xl:text-[15px] leading-relaxed text-[#a6a29a]">
            Built for institutions, teams, and organizations that demand private, real-time communication with zero noise and complete workspace isolation.
          </p>
        </motion.div>

        {/* Three Clean Hairline Pillars (no generic bento boxes) */}
        <div
          className="relative z-10 grid grid-cols-3 border-t pt-7"
          style={{ borderColor: 'rgba(201,169,110,0.16)' }}
        >
          {[
            { num: '01', title: 'Isolated Realms', sub: 'Dedicated workspace per organization' },
            { num: '02', title: 'Instant Relay', sub: 'Distributed real-time delivery' },
            { num: '03', title: 'Verified Entry', sub: 'One unique account via email OTP' },
          ].map((item, idx) => (
            <div
              key={item.num}
              className={`${idx > 0 ? 'border-l pl-6' : ''} pr-5`}
              style={{ borderColor: 'rgba(201,169,110,0.14)' }}
            >
              <span className="font-mono text-[10px] tracking-[0.22em] text-[#c9a96e]">
                {item.num}
              </span>
              <p className="mt-1 text-sm font-semibold text-[#f3efe6]">{item.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#8a867e]">{item.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Right Full-Height Auth Surface */}
      <section className="relative flex lg:col-span-5 flex-col justify-center bg-[#0d0f14] px-7 py-10 sm:px-12 xl:px-16">
        <div className="mx-auto w-full max-w-sm">
          {/* Mobile Brand */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <WargCrest className="h-9 w-9" />
            <span
              className="text-xl font-bold tracking-[0.28em]"
              style={{ fontFamily: "'Cinzel', Georgia, serif" }}
            >
              WARG
            </span>
          </div>

          <div className="mb-7">
            <h2
              className="text-2xl font-semibold tracking-wide text-[#f3efe6]"
              style={{ fontFamily: "'Cinzel', Georgia, serif" }}
            >
              {mode === 'register' && (otpStep ? 'Verify Email' : 'Create Account')}
              {mode === 'login' && 'Enter Workspace'}
              {mode === 'org' && (otpStep ? 'Verify Founder' : 'Found Workspace')}
              {mode === 'reset' && (otpStep ? 'Set New Password' : 'Reset Password')}
            </h2>
            <p className="mt-1.5 text-xs text-[#8f8b82]">
              {mode === 'register' && (otpStep ? `Enter the 6-digit code sent to ${email}.` : 'Register with your work or institute email.')}
              {mode === 'login' && 'Sign in with your verified credentials.'}
              {mode === 'org' && (otpStep ? `Verify ${email} to create workspace "${orgName}".` : 'Enter organization & founder details. You become Admin automatically after OTP verification.')}
              {mode === 'reset' && (otpStep ? `Enter the 6-digit code sent to ${email} and choose a new password.` : 'Enter your workspace ID and email to receive a one-time reset code.')}
            </p>
          </div>

          {/* Underline Tabs */}
          <div
            className="mb-7 flex gap-6 border-b"
            style={{ borderColor: 'rgba(201,169,110,0.14)' }}
          >
            {[
              { id: 'register', label: 'Register' },
              { id: 'login', label: 'Sign In' },
              { id: 'org', label: 'New Org' },
            ].map((t) => {
              const active = mode === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchMode(t.id)}
                  className="relative pb-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                  style={{ color: active ? '#e6d3ad' : '#6e6c67' }}
                >
                  {t.label}
                  {active && (
                    <motion.span
                      layoutId="warg-auth-tab"
                      className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#c9a96e]"
                    />
                  )}
                </button>
              )
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {(mode === 'register' || mode === 'org' || mode === 'reset') && otpStep ? (
                <motion.div
                  key="otp"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-4"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep(false)
                      setOtp('')
                      setError('')
                    }}
                    className="flex items-center gap-1 text-xs font-medium text-[#c9a96e] hover:opacity-80 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Back to details
                  </button>

                  <div className="flex items-center gap-2 text-xs text-[#c9a96e]">
                    <MailCheck className="h-4 w-4" />
                    <span>6-digit verification code</span>
                  </div>

                  <input
                    required
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full border bg-[#13161d] px-4 py-3.5 text-center font-mono text-2xl font-bold tracking-[0.5em] text-[#f3efe6] outline-none transition-colors focus:border-[#c9a96e]"
                    style={{ borderColor: 'rgba(201,169,110,0.2)', borderRadius: '6px' }}
                  />

                  {mode === 'reset' && (
                    <div>
                      <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#8f8b82]">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          required
                          minLength={8}
                          type={showPw ? 'text' : 'password'}
                          autoComplete="new-password"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 8 characters"
                          className="w-full border bg-[#13161d] pl-3.5 pr-10 py-2.5 text-sm text-[#f3efe6] placeholder-[#52545c] outline-none transition-colors focus:border-[#c9a96e]"
                          style={{ borderColor: 'rgba(201,169,110,0.16)', borderRadius: '6px' }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw((s) => !s)}
                          className="absolute right-3 top-2.5 text-[#6e6c67] hover:text-[#e6d3ad] cursor-pointer"
                          aria-label="Toggle password visibility"
                        >
                          {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {devOtpHint && (
                    <div
                      className="border px-3.5 py-2 text-[11px] text-[#d8c7a3]"
                      style={{
                        borderColor: 'rgba(201,169,110,0.28)',
                        background: 'rgba(201,169,110,0.06)',
                        borderRadius: '6px',
                      }}
                    >
                      Local OTP: <strong className="font-mono tracking-widest">{devOtpHint}</strong>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={resendTimer > 0 || loading}
                      onClick={requestOtp}
                      className="text-xs font-medium text-[#c9a96e] cursor-pointer disabled:opacity-40"
                    >
                      {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend code'}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  className="space-y-4"
                >
                  {mode === 'org' && (
                    <div>
                      <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#8f8b82]">
                        Organization Name
                      </label>
                      <input
                        required
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        placeholder="e.g. Apex Institute"
                        className="w-full border bg-[#13161d] px-3.5 py-2.5 text-sm text-[#f3efe6] placeholder-[#52545c] outline-none transition-colors focus:border-[#c9a96e]"
                        style={{ borderColor: 'rgba(201,169,110,0.16)', borderRadius: '6px' }}
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#8f8b82]">
                      Workspace ID
                    </label>
                    <input
                      required
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={orgSlug}
                      onChange={(e) => setOrgSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                      placeholder="my-workspace"
                      className="w-full border bg-[#13161d] px-3.5 py-2.5 font-mono text-sm text-[#f3efe6] placeholder-[#52545c] outline-none transition-colors focus:border-[#c9a96e]"
                      style={{ borderColor: 'rgba(201,169,110,0.16)', borderRadius: '6px' }}
                    />
                  </div>

                  {(mode === 'register' || mode === 'org') && (
                    <div>
                      <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#8f8b82]">
                        {mode === 'org' ? 'Founder / Admin Full Name' : 'Full Name'}
                      </label>
                      <input
                        required
                        value={displayName}
                        onChange={(e) => {
                          const v = e.target.value
                          setDisplayName(v ? v.charAt(0).toUpperCase() + v.slice(1) : '')
                        }}
                        placeholder="Your full name"
                        className="w-full border bg-[#13161d] px-3.5 py-2.5 text-sm text-[#f3efe6] placeholder-[#52545c] outline-none transition-colors focus:border-[#c9a96e]"
                        style={{ borderColor: 'rgba(201,169,110,0.16)', borderRadius: '6px' }}
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#8f8b82]">
                      Email Address
                    </label>
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@organization.com"
                      className="w-full border bg-[#13161d] px-3.5 py-2.5 text-sm text-[#f3efe6] placeholder-[#52545c] outline-none transition-colors focus:border-[#c9a96e]"
                      style={{ borderColor: 'rgba(201,169,110,0.16)', borderRadius: '6px' }}
                    />
                  </div>

                  {mode !== 'reset' && (
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#8f8b82]">
                          Password
                        </label>
                        {mode === 'login' && (
                          <button
                            type="button"
                            onClick={() => {
                              setPassword('')
                              switchMode('reset')
                            }}
                            className="text-[11px] font-medium text-[#c9a96e] hover:opacity-80 cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          required
                          minLength={8}
                          type={showPw ? 'text' : 'password'}
                          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 8 characters"
                          className="w-full border bg-[#13161d] pl-3.5 pr-10 py-2.5 text-sm text-[#f3efe6] placeholder-[#52545c] outline-none transition-colors focus:border-[#c9a96e]"
                          style={{ borderColor: 'rgba(201,169,110,0.16)', borderRadius: '6px' }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw((s) => !s)}
                          className="absolute right-3 top-2.5 text-[#6e6c67] hover:text-[#e6d3ad] cursor-pointer"
                          aria-label="Toggle password visibility"
                        >
                          {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {mode === 'reset' && (
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="flex items-center gap-1 text-xs font-medium text-[#c9a96e] hover:opacity-80 cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Back to Sign In
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {notice && (
              <p className="border border-[#c9a96e]/30 bg-[#c9a96e]/10 px-3 py-2 text-xs text-[#e6d3ad]" style={{ borderRadius: '6px' }}>
                {notice}
              </p>
            )}

            {error && (
              <p className="border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300" style={{ borderRadius: '6px' }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || ((mode === 'register' || mode === 'org' || mode === 'reset') && otpStep && otp.length !== 6)}
              className="mt-2 flex w-full items-center justify-center gap-2 py-3 text-xs font-bold uppercase tracking-[0.2em] text-[#090a0d] transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-45"
              style={{
                background: 'linear-gradient(135deg, #d7bc83 0%, #b89352 100%)',
                borderRadius: '6px',
              }}
            >
              <span>
                {loading
                  ? 'Processing...'
                  : mode === 'org'
                    ? otpStep
                      ? 'Verify & Found Workspace'
                      : 'Send Verification OTP'
                    : mode === 'register'
                      ? otpStep
                        ? 'Verify & Enter'
                        : 'Send Verification OTP'
                      : mode === 'reset'
                        ? otpStep
                          ? 'Reset & Sign In'
                          : 'Send Reset Code'
                        : 'Sign In'}
              </span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-7 flex items-center justify-center gap-1.5 text-[11px] text-[#6e6c67]">
            <Lock className="h-3 w-3 text-[#c9a96e]/70" />
            <span>One unique account per email</span>
          </div>
        </div>
      </section>
    </div>
  )
}

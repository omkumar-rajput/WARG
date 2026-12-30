import { useRef } from 'react'
import { motion } from 'framer-motion'
import { Sun, Moon, Upload, Palette, Sliders, Shield, Volume2, Server, Sparkles } from 'lucide-react'
import { ACCENT_THEMES, WALLPAPERS } from '../data/mockData'

function Toggle({ checked, onChange, label, desc }) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <div>
        <p className="text-sm font-semibold">{label}</p>
        {desc && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{desc}</p>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className="relative h-6 w-11 rounded-full transition-colors cursor-pointer"
        style={{ background: checked ? 'var(--accent)' : 'var(--bg-surface-hover)' }}
      >
        <motion.span
          animate={{ x: checked ? 22 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          className="absolute top-1 left-0 h-4 w-4 rounded-full bg-[#09090b]"
        />
      </button>
    </div>
  )
}

export default function SettingsView({
  theme,
  onSetTheme,
  accentId,
  onSetAccent,
  wallpaperId,
  onSetWallpaper,
  customWallpaperUrl,
  onUploadWallpaper,
  wallpaperBlur,
  onSetBlur,
  wallpaperDim,
  onSetDim,
  bubbleStyle,
  onSetBubbleStyle,
  density,
  onSetDensity,
  prefs,
  onUpdatePrefs,
  isLive,
  onOpenAuth,
}) {
  const fileRef = useRef(null)
  const activeWp = WALLPAPERS.find((w) => w.id === wallpaperId) || WALLPAPERS[0]

  function handleUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onUploadWallpaper(reader.result)
    reader.readAsDataURL(file)
  }

  return (
    <main className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
              <Sparkles className="h-6 w-6" style={{ color: 'var(--accent)' }} />
              Customization Studio
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              Make JAWAIS unmistakably yours — every tweak updates live.
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={onOpenAuth}
            className="flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold cursor-pointer"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
          >
            <Server className="h-4 w-4" style={{ color: isLive ? '#34d399' : 'var(--accent)' }} />
            {isLive ? 'Live Cluster Active (:8088)' : 'Connect Spring Boot Backend'}
          </motion.button>
        </header>

        {/* Live Mini Preview */}
        <section
          className="relative overflow-hidden rounded-3xl border p-6 shadow-xl"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div
            className={`absolute inset-0 ${customWallpaperUrl ? '' : activeWp.className}`}
            style={{
              ...(customWallpaperUrl
                ? { backgroundImage: `url(${customWallpaperUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                : activeWp.style),
              filter: `blur(${wallpaperBlur}px)`,
              transform: wallpaperBlur > 0 ? 'scale(1.06)' : 'none',
            }}
          />
          <div className="absolute inset-0" style={{ background: '#000', opacity: wallpaperDim / 100 }} />

          <div className="relative z-10 space-y-2.5">
            <span className="inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest backdrop-blur-xl" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
              Live Preview
            </span>
            <div className="flex justify-start">
              <div
                className={`max-w-xs border px-4 py-2.5 text-sm backdrop-blur-xl ${bubbleStyle === 'pill' ? 'rounded-[24px]' : bubbleStyle === 'minimal' ? 'rounded-xl' : 'rounded-2xl'}`}
                style={{ background: 'var(--bubble-in)', borderColor: 'var(--bubble-in-border)' }}
              >
                Wait, this wallpaper + blur combo goes insane 🔥
              </div>
            </div>
            <div className="flex justify-end">
              <div
                className={`max-w-xs px-4 py-2.5 text-sm font-semibold ${bubbleStyle === 'pill' ? 'rounded-[24px]' : bubbleStyle === 'minimal' ? 'rounded-xl' : 'rounded-2xl'}`}
                style={
                  bubbleStyle === 'minimal'
                    ? { background: 'rgb(var(--accent-rgb) / 0.18)', border: '1px solid rgb(var(--accent-rgb) / 0.45)' }
                    : { background: 'var(--accent)', color: 'var(--accent-ink)' }
                }
              >
                60fps glass vibes & live across 2 backend nodes ⚡
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Theme & Accent */}
          <section className="rounded-3xl border p-5 space-y-5" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider">
              <Palette className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              Theme & Accent
            </h2>

            <div className="flex gap-2 rounded-2xl p-1" style={{ background: 'var(--bg-surface)' }}>
              {[
                { id: 'dark', label: 'Dark Mode', icon: Moon },
                { id: 'light', label: 'Light Mode', icon: Sun },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => onSetTheme(id)}
                  className="relative flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold cursor-pointer"
                  style={{ color: theme === id ? 'var(--accent-ink)' : 'var(--text-secondary)' }}
                >
                  {theme === id && (
                    <motion.div
                      layoutId="settings-theme-pill"
                      className="absolute inset-0 rounded-xl"
                      style={{ background: 'var(--accent)' }}
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">{label}</span>
                </button>
              ))}
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Accent Color</p>
              <div className="flex flex-wrap gap-2.5">
                {ACCENT_THEMES.map((a) => (
                  <motion.button
                    key={a.id}
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => onSetAccent(a.id)}
                    title={a.name}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 cursor-pointer"
                    style={{
                      background: a.hex,
                      borderColor: accentId === a.id ? '#fff' : 'transparent',
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Bubble Style</p>
                <div className="flex gap-2">
                  {['glass', 'pill', 'minimal'].map((s) => (
                    <button
                      key={s}
                      onClick={() => onSetBubbleStyle(s)}
                      className="flex-1 rounded-xl border py-2 text-xs font-bold capitalize cursor-pointer"
                      style={{
                        background: bubbleStyle === s ? 'rgb(var(--accent-rgb) / 0.16)' : 'var(--bg-surface)',
                        borderColor: bubbleStyle === s ? 'var(--accent)' : 'var(--border-subtle)',
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Density</p>
                <div className="flex gap-2">
                  {['compact', 'cozy', 'airy'].map((d) => (
                    <button
                      key={d}
                      onClick={() => onSetDensity(d)}
                      className="flex-1 rounded-xl border py-2 text-xs font-bold capitalize cursor-pointer"
                      style={{
                        background: density === d ? 'rgb(var(--accent-rgb) / 0.16)' : 'var(--bg-surface)',
                        borderColor: density === d ? 'var(--accent)' : 'var(--border-subtle)',
                      }}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Wallpaper Studio */}
          <section className="rounded-3xl border p-5 space-y-4" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider">
              <Sliders className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              Chat Wallpapers
            </h2>

            <div className="grid grid-cols-3 gap-2.5">
              {WALLPAPERS.map((wp) => (
                <button
                  key={wp.id}
                  onClick={() => onSetWallpaper(wp.id)}
                  className={`relative h-16 overflow-hidden rounded-2xl border-2 transition-transform hover:scale-[1.03] cursor-pointer ${wp.className}`}
                  style={{
                    ...wp.style,
                    borderColor: !customWallpaperUrl && wallpaperId === wp.id ? 'var(--accent)' : 'var(--border-subtle)',
                  }}
                >
                  <span className="absolute bottom-1 left-2 text-[10px] font-bold drop-shadow">{wp.name}</span>
                </button>
              ))}
            </div>

            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
            <button
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed py-2.5 text-xs font-bold hover:border-[var(--accent)] cursor-pointer"
              style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-surface)' }}
            >
              <Upload className="h-4 w-4" />
              Upload Custom Wallpaper
            </button>

            <div className="space-y-3 pt-1">
              <div>
                <div className="mb-1 flex justify-between text-xs font-semibold">
                  <span>Blur</span>
                  <span className="font-mono opacity-70">{wallpaperBlur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={wallpaperBlur}
                  onChange={(e) => onSetBlur(Number(e.target.value))}
                  className="jawais-slider w-full"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs font-semibold">
                  <span>Dim Overlay</span>
                  <span className="font-mono opacity-70">{wallpaperDim}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={65}
                  value={wallpaperDim}
                  onChange={(e) => onSetDim(Number(e.target.value))}
                  className="jawais-slider w-full"
                />
              </div>
            </div>
          </section>

          {/* Sound & Notifications */}
          <section className="rounded-3xl border p-5" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider">
              <Volume2 className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              Sound & Notifications
            </h2>
            <Toggle
              checked={prefs.sounds}
              onChange={(v) => onUpdatePrefs({ sounds: v })}
              label="Message sound effects"
              desc="Subtle tactile chime on send & receive"
            />
            <Toggle
              checked={prefs.desktopAlerts}
              onChange={(v) => onUpdatePrefs({ desktopAlerts: v })}
              label="Desktop notifications"
              desc="Show previews when tab is in background"
            />
          </section>

          {/* Privacy */}
          <section className="rounded-3xl border p-5" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider">
              <Shield className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              Privacy Preferences
            </h2>
            <Toggle
              checked={prefs.readReceipts}
              onChange={(v) => onUpdatePrefs({ readReceipts: v })}
              label="Read receipts"
              desc="Show double-tick read status"
            />
            <Toggle
              checked={prefs.typingIndicator}
              onChange={(v) => onUpdatePrefs({ typingIndicator: v })}
              label="Typing indicator"
              desc="Broadcast animated typing waves live"
            />
          </section>
        </div>
      </div>
    </main>
  )
}

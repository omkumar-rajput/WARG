import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronRight,
  ChevronLeft,
  User,
  Palette,
  Image as ImageIcon,
  Bell,
  Shield,
  LogOut,
  Sun,
  Moon,
  Upload,
} from 'lucide-react'
import { ACCENT_THEMES, WALLPAPERS } from '../data/mockData'
import ReadStatus from './ReadStatus'

function ToggleRow({ checked, onChange, label, desc }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b py-3.5 last:border-b-0" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {desc && <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{desc}</p>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className="relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer"
        style={{ background: checked ? 'var(--accent)' : 'var(--bg-surface-hover)' }}
        aria-pressed={checked}
      >
        <motion.span
          animate={{ x: checked ? 22 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          className="absolute top-1 left-0 h-4 w-4 rounded-full bg-white shadow"
        />
      </button>
    </div>
  )
}

function MenuRow({ icon: Icon, title, subtitle, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-white/5 border-b last:border-b-0 cursor-pointer"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{ background: 'var(--bg-surface)', color: 'var(--accent)' }}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />
    </button>
  )
}

export default function SettingsView({
  user,
  theme,
  onSetTheme,
  wargTheme,
  onSetWargTheme,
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
  blockedNames,
  onUnblockName,
  onOpenProfile,
  onLogout,
  contacts = [],
  callPolicy = 'ALLOWLIST',
  allowedCallerIds = [],
  onChangeCallPolicy,
  onToggleCallPermission,
}) {
  const [page, setPage] = useState('menu')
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
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-8" style={{ paddingTop: 'max(1.25rem, env(safe-area-inset-top))' }}>
      <div className="mx-auto max-w-2xl">
        <AnimatePresence mode="wait">
          {page === 'menu' ? (
            <motion.div
              key="menu"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18 }}
            >
              <h1 className="text-2xl font-bold tracking-tight mb-5">Settings</h1>

              {/* Profile summary card */}
              <button
                onClick={onOpenProfile}
                className="mb-5 flex w-full items-center gap-4 rounded-2xl border p-4 text-left hover:bg-white/5 cursor-pointer"
                style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}
              >
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold overflow-hidden"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  {user.photoUrl ? (
                    <img src={user.photoUrl} alt={user.displayName} className="h-full w-full object-cover" />
                  ) : (
                    user.avatar
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold truncate">{user.displayName}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{user.bio || 'Edit name, photo & bio'}</p>
                </div>
                <ChevronRight className="h-4 w-4 opacity-50" />
              </button>

              {/* Quick Toggles */}
              <div className="mb-5 rounded-2xl border px-5 py-1" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
                <ToggleRow
                  checked={wargTheme}
                  onChange={onSetWargTheme}
                  label="WARG signature theme"
                  desc="Obsidian & brushed gold (dark) / parchment & bronze (light)"
                />
                <ToggleRow
                  checked={theme === 'dark'}
                  onChange={(on) => onSetTheme(on ? 'dark' : 'light')}
                  label="Dark mode"
                  desc="Switch between dark and light themes"
                />
                <ToggleRow
                  checked={prefs.sounds}
                  onChange={(v) => onUpdatePrefs({ sounds: v })}
                  label="Message sounds"
                />
                <ToggleRow
                  checked={prefs.readReceipts}
                  onChange={(v) => onUpdatePrefs({ readReceipts: v })}
                  label="Read receipts"
                  desc="Show double-tick seen status on messages"
                />
              </div>

              {/* Dedicated Sub-Pages */}
              <div className="overflow-hidden rounded-2xl border" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
                <MenuRow icon={User} title="Account & Profile" subtitle="Name, profile photo, bio & workspace role" onClick={onOpenProfile} />
                <MenuRow icon={Palette} title="Appearance" subtitle="Theme, accent color, bubble shape & spacing" onClick={() => setPage('appearance')} />
                <MenuRow icon={ImageIcon} title="Chat Wallpaper" subtitle="Live preview, custom photo, blur & dim" onClick={() => setPage('wallpaper')} />
                <MenuRow icon={Bell} title="Notifications" subtitle="Sounds, alerts & message previews" onClick={() => setPage('notifications')} />
                <MenuRow icon={Shield} title="Privacy & Blocked Users" subtitle={`Read status, typing indicator & ${blockedNames.length} blocked`} onClick={() => setPage('privacy')} />
                <MenuRow icon={LogOut} title="Log Out" subtitle={`Signed in as ${user.email}`} onClick={onLogout} />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={page}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.18 }}
            >
              <button
                onClick={() => setPage('menu')}
                className="mb-4 flex items-center gap-1.5 text-sm font-semibold hover:opacity-100 opacity-80 cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                <ChevronLeft className="h-4 w-4" />
                Back to Settings
              </button>

              {page === 'appearance' && (
                <div className="space-y-5">
                  <h2 className="text-xl font-bold">Appearance</h2>
                  <div className="rounded-2xl border p-5 space-y-5" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
                    <div className="flex gap-2">
                      {[
                        { id: 'dark', label: 'Dark', icon: Moon },
                        { id: 'light', label: 'Light', icon: Sun },
                      ].map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          onClick={() => onSetTheme(id)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium cursor-pointer"
                          style={{
                            background: theme === id ? 'rgb(var(--accent-rgb) / 0.14)' : 'var(--bg-surface)',
                            borderColor: theme === id ? 'var(--accent)' : 'var(--border-subtle)',
                            color: theme === id ? 'var(--accent)' : 'var(--text-primary)',
                          }}
                        >
                          <Icon className="h-4 w-4" />
                          {label}
                        </button>
                      ))}
                    </div>

                    <div>
                      <p className="mb-2.5 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Accent color (minimal palette)</p>
                      <div className="flex gap-3">
                        {ACCENT_THEMES.map((a) => (
                          <button
                            key={a.id}
                            onClick={() => onSetAccent(a.id)}
                            title={a.name}
                            className="h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer"
                            style={{ background: a.hex, borderColor: accentId === a.id ? 'var(--text-primary)' : 'transparent' }}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Bubble shape</p>
                      <div className="flex gap-2">
                        {['glass', 'pill', 'minimal'].map((s) => (
                          <button
                            key={s}
                            onClick={() => onSetBubbleStyle(s)}
                            className="flex-1 rounded-xl border py-2 text-xs font-semibold capitalize cursor-pointer"
                            style={{
                              background: bubbleStyle === s ? 'rgb(var(--accent-rgb) / 0.14)' : 'var(--bg-surface)',
                              borderColor: bubbleStyle === s ? 'var(--accent)' : 'var(--border-subtle)',
                            }}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Spacing</p>
                      <div className="flex gap-2">
                        {['compact', 'cozy', 'airy'].map((d) => (
                          <button
                            key={d}
                            onClick={() => onSetDensity(d)}
                            className="flex-1 rounded-xl border py-2 text-xs font-semibold capitalize cursor-pointer"
                            style={{
                              background: density === d ? 'rgb(var(--accent-rgb) / 0.14)' : 'var(--bg-surface)',
                              borderColor: density === d ? 'var(--accent)' : 'var(--border-subtle)',
                            }}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Read Status Guide */}
                    <div className="rounded-xl p-3.5" style={{ background: 'var(--bg-surface)' }}>
                      <p className="text-xs font-semibold mb-2.5" style={{ color: 'var(--text-secondary)' }}>
                        Read receipt ticks
                      </p>
                      <div
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-xs font-medium"
                        style={{ background: 'var(--bubble-out)', color: 'var(--bubble-out-ink)' }}
                      >
                        <span className="flex items-center gap-1.5"><ReadStatus status="sent" size={15} /> Sent</span>
                        <span className="flex items-center gap-1.5"><ReadStatus status="delivered" size={15} /> Delivered</span>
                        <span className="flex items-center gap-1.5"><ReadStatus status="read" size={15} /> Read</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {page === 'wallpaper' && (
                <div className="space-y-5">
                  <h2 className="text-xl font-bold">Chat Wallpaper</h2>
                  {/* Live preview */}
                  <div className="relative overflow-hidden rounded-2xl border p-5" style={{ borderColor: 'var(--border-strong)' }}>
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
                    <div className="relative z-10 space-y-2">
                      <div className="inline-block rounded-xl px-3.5 py-2 text-xs border" style={{ background: 'var(--bubble-in)', borderColor: 'var(--bubble-in-border)' }}>
                        Preview looks calm & clean!
                      </div>
                      <div className="flex justify-end">
                        <div className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs" style={{ background: 'var(--bubble-out)', color: 'var(--bubble-out-ink)' }}>
                          Easy on the eyes <ReadStatus status="read" size={18} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border p-5 space-y-4" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
                    <div className="grid grid-cols-3 gap-2.5">
                      {WALLPAPERS.map((wp) => (
                        <button
                          key={wp.id}
                          onClick={() => onSetWallpaper(wp.id)}
                          className={`relative h-14 rounded-xl border-2 cursor-pointer ${wp.className}`}
                          style={{
                            ...wp.style,
                            borderColor: !customWallpaperUrl && wallpaperId === wp.id ? 'var(--accent)' : 'var(--border-subtle)',
                          }}
                        >
                          <span className="absolute bottom-1 left-2 text-[10px] font-medium">{wp.name}</span>
                        </button>
                      ))}
                    </div>

                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
                    <button
                      onClick={() => fileRef.current?.click()}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-2.5 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer"
                      style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-surface)' }}
                    >
                      <Upload className="h-4 w-4" />
                      Upload custom wallpaper
                    </button>

                    <div className="space-y-3">
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-medium">
                          <span>Blur</span>
                          <span className="font-mono opacity-70">{wallpaperBlur}px</span>
                        </div>
                        <input type="range" min={0} max={24} value={wallpaperBlur} onChange={(e) => onSetBlur(Number(e.target.value))} className="jawais-slider w-full" />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-medium">
                          <span>Dim overlay</span>
                          <span className="font-mono opacity-70">{wallpaperDim}%</span>
                        </div>
                        <input type="range" min={0} max={65} value={wallpaperDim} onChange={(e) => onSetDim(Number(e.target.value))} className="jawais-slider w-full" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {page === 'notifications' && (
                <div className="space-y-4">
                  <h2 className="text-xl font-bold">Notifications</h2>
                  <div className="rounded-2xl border px-5 py-1" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
                    <ToggleRow checked={prefs.sounds} onChange={(v) => onUpdatePrefs({ sounds: v })} label="Message sounds" desc="Play a quiet chime when receiving messages" />
                    <ToggleRow checked={prefs.desktopAlerts} onChange={(v) => onUpdatePrefs({ desktopAlerts: v })} label="Desktop notifications" desc="Show banner alerts when browser tab is unfocused" />
                    <ToggleRow checked={prefs.showPreview} onChange={(v) => onUpdatePrefs({ showPreview: v })} label="Show message preview" desc="Display message text inside notifications" />
                  </div>
                </div>
              )}

              {page === 'privacy' && (
                <div className="space-y-4">
                  <h2 className="text-xl font-bold">Privacy & Blocked Users</h2>
                  <div className="rounded-2xl border px-5 py-1" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
                    <ToggleRow checked={prefs.readReceipts} onChange={(v) => onUpdatePrefs({ readReceipts: v })} label="Read receipts" desc="If off, others won’t see when you’ve read their messages" />
                    <ToggleRow checked={prefs.typingIndicator} onChange={(v) => onUpdatePrefs({ typingIndicator: v })} label="Typing indicator" desc="Let others know while you are typing" />
                    <ToggleRow checked={prefs.showOnline} onChange={(v) => onUpdatePrefs({ showOnline: v })} label="Online visibility" desc="Show glowing green status when active" />
                  </div>

                  <div className="rounded-2xl border p-5 space-y-4" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
                    <div>
                      <h3 className="text-sm font-semibold">Who can call me</h3>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        Control which workspace members are allowed to voice or video call you.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'ALLOWLIST', label: 'Approved only', desc: 'Only members you allow' },
                        { id: 'EVERYONE', label: 'Everyone', desc: 'All workspace members' },
                        { id: 'NOBODY', label: 'No one', desc: 'Mute all incoming calls' },
                      ].map((opt) => {
                        const active = callPolicy === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onChangeCallPolicy?.(opt.id)}
                            className="rounded-xl border p-3 text-left transition-colors cursor-pointer"
                            style={{
                              background: active ? 'rgb(var(--accent-rgb) / 0.14)' : 'var(--bg-surface)',
                              borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                            }}
                          >
                            <p className="text-xs font-bold" style={{ color: active ? 'var(--accent)' : 'var(--text-primary)' }}>
                              {opt.label}
                            </p>
                            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                              {opt.desc}
                            </p>
                          </button>
                        )
                      })}
                    </div>

                    {callPolicy === 'ALLOWLIST' && (
                      <div className="pt-2 border-t space-y-1" style={{ borderColor: 'var(--border-subtle)' }}>
                        <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                          Approved callers ({allowedCallerIds.length})
                        </p>
                        {contacts.length === 0 ? (
                          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            No other members in your workspace yet.
                          </p>
                        ) : (
                          contacts.map((c) => {
                            const allowed = allowedCallerIds.includes(c.id)
                            return (
                              <div
                                key={c.id}
                                className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0"
                                style={{ borderColor: 'var(--border-subtle)' }}
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium">{c.name}</p>
                                  <p className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                    {allowed ? 'Allowed to call you' : 'Cannot call you'}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onToggleCallPermission?.(c.id, !allowed)}
                                  aria-pressed={allowed}
                                  className="relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer"
                                  style={{ background: allowed ? 'var(--accent)' : 'var(--bg-surface-hover)' }}
                                >
                                  <motion.span
                                    animate={{ x: allowed ? 22 : 2 }}
                                    transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                                    className="absolute top-1 left-0 h-4 w-4 rounded-full bg-white shadow"
                                  />
                                </button>
                              </div>
                            )
                          })
                        )}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border p-5" style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-subtle)' }}>
                    <h3 className="text-sm font-semibold mb-3">Blocked Users ({blockedNames.length})</h3>
                    {blockedNames.length === 0 ? (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No blocked users.</p>
                    ) : (
                      <div className="space-y-2">
                        {blockedNames.map((name) => (
                          <div key={name} className="flex items-center justify-between rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface)' }}>
                            <span className="text-sm font-medium">{name}</span>
                            <button
                              onClick={() => onUnblockName(name)}
                              className="text-xs font-semibold cursor-pointer"
                              style={{ color: 'var(--accent)' }}
                            >
                              Unblock
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}

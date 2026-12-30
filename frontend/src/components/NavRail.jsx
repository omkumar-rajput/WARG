import { motion } from 'framer-motion'
import {
  MessageSquare,
  MessagesSquare,
  Users,
  Star,
  User,
  Settings,
  ShieldCheck,
  Sun,
  Moon,
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'chats', label: 'Chats', icon: MessageSquare },
  { id: 'channels', label: 'Groups', icon: MessagesSquare },
  { id: 'contacts', label: 'Contacts', icon: Users },
  { id: 'starred', label: 'Starred', icon: Star },
]

export default function NavRail({
  activeView,
  onSelect,
  theme,
  onToggleTheme,
  user,
  isLive,
  isMobile = false,
  totalUnread = 0,
}) {
  // WhatsApp-style Bottom Navigation Bar on phones
  if (isMobile) {
    const mobileTabs = [
      { id: 'chats', label: 'Chats', icon: MessageSquare, badge: totalUnread },
      { id: 'channels', label: 'Groups', icon: MessagesSquare },
      { id: 'contacts', label: 'Contacts', icon: Users },
      user?.role === 'ADMIN'
        ? { id: 'admin', label: 'Admin', icon: ShieldCheck }
        : { id: 'starred', label: 'Starred', icon: Star },
      { id: 'settings', label: 'Settings', icon: Settings },
    ]
    return (
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t px-1 pt-1.5 backdrop-blur-2xl"
        style={{
          background: 'var(--bg-rail)',
          borderColor: 'var(--border-subtle)',
          paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
        }}
        aria-label="Mobile navigation"
      >
        {mobileTabs.map(({ id, label, icon: Icon, badge }) => {
          const active = activeView === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-label={label}
              className="relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1 cursor-pointer"
              style={{ color: active ? 'var(--accent)' : 'var(--text-secondary)' }}
            >
              <span
                className="relative flex h-8 w-14 items-center justify-center rounded-full transition-colors"
                style={{ background: active ? 'rgb(var(--accent-rgb) / 0.16)' : 'transparent' }}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
                {badge > 0 && (
                  <span
                    className="absolute right-2 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold leading-none"
                    style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </span>
              <span className={`text-[10px] leading-tight ${active ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          )
        })}
      </nav>
    )
  }

  return (
    <aside
      className="flex h-full w-[72px] shrink-0 flex-col items-center justify-between border-r py-4 backdrop-blur-2xl"
      style={{ background: 'var(--bg-rail)', borderColor: 'var(--border-subtle)' }}
      aria-label="Primary navigation"
    >
      <div className="flex flex-col items-center gap-5">
        {/* Brand crest */}
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => onSelect('chats')}
          title="WARG Workspace"
          className="relative flex h-11 w-11 items-center justify-center rounded-2xl font-bold text-lg cursor-pointer"
          style={{
            background: '#0d0f14',
            color: '#c9a96e',
            border: '1px solid rgba(201,169,110,0.45)',
            fontFamily: "'Cinzel', Georgia, serif",
          }}
        >
          W
        </motion.button>

        {/* Nav Icons */}
        <nav className="flex flex-col items-center gap-2">
          {[...NAV_ITEMS, ...(user?.role === 'ADMIN' ? [{ id: 'admin', label: 'Admin Console', icon: ShieldCheck }] : [])].map(({ id, label, icon: Icon, badge }) => {
            const active = activeView === id
            return (
              <motion.button
                key={id}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => onSelect(id)}
                title={label}
                aria-label={label}
                className="relative flex h-11 w-11 items-center justify-center rounded-2xl transition-colors cursor-pointer"
                style={{
                  color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                }}
              >
                {active && (
                  <motion.div
                    layoutId="rail-active-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-2xl accent-glow"
                    style={{ background: 'var(--accent)' }}
                  />
                )}
                <Icon className="relative z-10 h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
                {badge && !active && (
                  <span
                    className="absolute right-1.5 top-1.5 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold"
                    style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
                  >
                    {badge}
                  </span>
                )}
              </motion.button>
            )
          })}
        </nav>
      </div>

      {/* Bottom controls */}
      <div className="flex flex-col items-center gap-2.5">
        <motion.button
          whileHover={{ scale: 1.08, rotate: 18 }}
          whileTap={{ scale: 0.92 }}
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          aria-label="Toggle theme"
          className="flex h-10 w-10 items-center justify-center rounded-2xl transition-colors cursor-pointer"
          style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
        >
          {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => onSelect('settings')}
          title="Settings & Customization"
          aria-label="Settings"
          className="relative flex h-10 w-10 items-center justify-center rounded-2xl transition-colors cursor-pointer"
          style={{
            color: activeView === 'settings' ? 'var(--accent-ink)' : 'var(--text-secondary)',
            background: activeView === 'settings' ? 'transparent' : 'var(--bg-surface)',
          }}
        >
          {activeView === 'settings' && (
            <motion.div
              layoutId="rail-active-pill"
              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              className="absolute inset-0 rounded-2xl accent-glow"
              style={{ background: 'var(--accent)' }}
            />
          )}
          <Settings className="relative z-10 h-4.5 w-4.5" />
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => onSelect('profile')}
          title={user.displayName}
          aria-label="Profile"
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold cursor-pointer overflow-visible"
          style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
        >
          {user.photoUrl ? (
            <img src={user.photoUrl} alt={user.displayName} className="h-full w-full rounded-full object-cover" />
          ) : (
            user.avatar || <User className="h-4 w-4" />
          )}
          <span className="online-pulse absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#09090b] bg-emerald-400" />
        </motion.button>
      </div>
    </aside>
  )
}

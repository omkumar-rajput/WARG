import { motion } from 'framer-motion'
import {
  MessageSquare,
  Hash,
  Users,
  Star,
  Image as ImageIcon,
  Bell,
  User,
  Settings,
  Sun,
  Moon,
  Zap,
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'chats', label: 'Chats', icon: MessageSquare },
  { id: 'channels', label: 'Channels', icon: Hash },
  { id: 'contacts', label: 'Contacts', icon: Users },
  { id: 'starred', label: 'Starred', icon: Star },
  { id: 'media', label: 'Media Vault', icon: ImageIcon },
  { id: 'notifications', label: 'Activity', icon: Bell, badge: 2 },
]

export default function NavRail({ activeView, onSelect, theme, onToggleTheme, user, isLive }) {
  return (
    <aside
      className="flex h-full w-[72px] shrink-0 flex-col items-center justify-between border-r py-4 backdrop-blur-2xl"
      style={{ background: 'var(--bg-rail)', borderColor: 'var(--border-subtle)' }}
      aria-label="Primary navigation"
    >
      <div className="flex flex-col items-center gap-5">
        {/* Brand squircle */}
        <motion.button
          whileHover={{ scale: 1.08, rotate: -4 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => onSelect('chats')}
          title="JAWAIS Workspace"
          className="relative flex h-11 w-11 items-center justify-center rounded-2xl font-extrabold text-lg accent-glow cursor-pointer"
          style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
        >
          J
          <span
            className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#09090b] text-[8px]"
            style={{ background: isLive ? '#34d399' : '#fbbf24' }}
            title={isLive ? 'Connected to live Spring Boot cluster' : 'Interactive demo mode'}
          >
            <Zap className="h-2.5 w-2.5 text-[#09090b]" />
          </span>
        </motion.button>

        {/* Nav Icons */}
        <nav className="flex flex-col items-center gap-2">
          {NAV_ITEMS.map(({ id, label, icon: Icon, badge }) => {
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

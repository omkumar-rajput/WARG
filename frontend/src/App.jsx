import { useState, useEffect, useMemo, useRef } from 'react'
import { AnimatePresence } from 'framer-motion'
import {
  ACCENT_THEMES,
  WALLPAPERS,
  INITIAL_USER,
  INITIAL_CONVERSATIONS,
} from './data/mockData'
import { createStompClient, api } from './lib/api'
import NavRail from './components/NavRail'
import ConversationList from './components/ConversationList'
import ChatCanvas from './components/ChatCanvas'
import InfoDrawer from './components/InfoDrawer'
import SettingsView from './components/SettingsView'
import AuthModal from './components/AuthModal'
import {
  ContactsView,
  StarredView,
  MediaVaultView,
  NotificationsView,
  ProfileView,
} from './components/SideViews'

function formatNow() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function App() {
  const [activeView, setActiveView] = useState('chats')
  const [theme, setTheme] = useState(() => localStorage.getItem('jawais_theme') || 'dark')
  const [accentId, setAccentId] = useState(() => localStorage.getItem('jawais_accent') || 'lime')
  const [wallpaperId, setWallpaperId] = useState(() => localStorage.getItem('jawais_wp') || 'obsidian-mesh')
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState(null)
  const [wallpaperBlur, setWallpaperBlur] = useState(0)
  const [wallpaperDim, setWallpaperDim] = useState(12)
  const [bubbleStyle, setBubbleStyle] = useState('glass')
  const [density, setDensity] = useState('cozy')
  const [prefs, setPrefs] = useState({
    sounds: true,
    desktopAlerts: true,
    readReceipts: true,
    typingIndicator: true,
  })

  const [user, setUser] = useState(INITIAL_USER)
  const [isLive, setIsLive] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const stompRef = useRef(null)

  const [conversations, setConversations] = useState(INITIAL_CONVERSATIONS)
  const [selectedId, setSelectedId] = useState(INITIAL_CONVERSATIONS[0].id)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const [infoOpen, setInfoOpen] = useState(true)

  const selectedConv = useMemo(
    () => conversations.find((c) => c.id === selectedId) || conversations[0],
    [conversations, selectedId],
  )
  const activeWallpaper = useMemo(
    () => WALLPAPERS.find((w) => w.id === wallpaperId) || WALLPAPERS[0],
    [wallpaperId],
  )

  // Apply Dark / Light theme live
  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'light')
    root.classList.add(theme)
    localStorage.setItem('jawais_theme', theme)
  }, [theme])

  // Apply Accent color live
  useEffect(() => {
    const accent = ACCENT_THEMES.find((a) => a.id === accentId) || ACCENT_THEMES[0]
    const root = document.documentElement
    root.style.setProperty('--accent', accent.hex)
    root.style.setProperty('--accent-rgb', accent.rgb)
    root.style.setProperty('--accent-ink', accent.ink)
    localStorage.setItem('jawais_accent', accentId)
  }, [accentId])

  useEffect(() => {
    localStorage.setItem('jawais_wp', wallpaperId)
  }, [wallpaperId])

  // Keyboard shortcut: Esc closes modals
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setAuthOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Cleanup STOMP on unmount
  useEffect(() => () => stompRef.current?.deactivate(), [])

  function handleAuthenticated(backendUser, orgSlug, token) {
    setUser({
      id: backendUser.id,
      displayName: backendUser.displayName,
      email: backendUser.email,
      role: backendUser.role,
      orgSlug,
      orgName: orgSlug,
      avatar: backendUser.displayName.slice(0, 2).toUpperCase(),
      avatarGrad: 'from-lime-400 to-emerald-500',
      bio: 'Authenticated via stateless JWT on the live Spring Boot cluster.',
    })
    setIsLive(true)
    api.heartbeat().catch(() => {})

    const client = createStompClient(token, () => {
      client.publish({ destination: '/app/presence/heartbeat' })
    })
    client.activate()
    stompRef.current = client
  }

  function appendMessage(convId, newMsg) {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, unread: 0, messages: [...c.messages, newMsg] } : c)),
    )
    // Simulate smooth Sent -> Delivered -> Read tick progression
    if (newMsg.senderId === 'me') {
      setTimeout(() => updateMsgStatus(convId, newMsg.id, 'delivered'), 650)
      setTimeout(() => updateMsgStatus(convId, newMsg.id, 'read'), 1500)
    }
  }

  function updateMsgStatus(convId, msgId, status) {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, status } : m)) }
          : c,
      ),
    )
  }

  function handleSendMessage(content, replyTo) {
    appendMessage(selectedConv.id, {
      id: `m-${Date.now()}`,
      senderId: 'me',
      senderName: user.displayName,
      avatar: user.avatar,
      grad: user.avatarGrad || 'from-lime-400 to-emerald-500',
      content,
      time: formatNow(),
      date: 'Today',
      status: 'sent',
      replyTo: replyTo ? { senderName: replyTo.senderName, content: replyTo.content } : undefined,
      reactions: {},
    })
  }

  function handleSendGif(gif) {
    appendMessage(selectedConv.id, {
      id: `g-${Date.now()}`,
      senderId: 'me',
      senderName: user.displayName,
      kind: 'gif',
      gif,
      content: gif.title,
      time: formatNow(),
      date: 'Today',
      status: 'sent',
      reactions: {},
    })
  }

  function handleSendVoice() {
    appendMessage(selectedConv.id, {
      id: `v-${Date.now()}`,
      senderId: 'me',
      senderName: user.displayName,
      kind: 'voice',
      duration: '0:18',
      content: 'Voice note',
      time: formatNow(),
      date: 'Today',
      status: 'sent',
      reactions: {},
    })
  }

  function handleSendImage(imageTitle, imageUrl) {
    appendMessage(selectedConv.id, {
      id: `i-${Date.now()}`,
      senderId: 'me',
      senderName: user.displayName,
      kind: 'image',
      imageTitle,
      imageUrl,
      content: imageTitle,
      time: formatNow(),
      date: 'Today',
      status: 'sent',
      reactions: {},
    })
  }

  function handleToggleReaction(msgId, emoji) {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== selectedConv.id) return c
        return {
          ...c,
          messages: c.messages.map((m) => {
            if (m.id !== msgId) return m
            const next = { ...(m.reactions || {}) }
            if (next[emoji]) next[emoji] = next[emoji] + 1
            else next[emoji] = 1
            return { ...m, reactions: next }
          }),
        }
      }),
    )
  }

  function handleToggleStar(msgId) {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === selectedConv.id
          ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, starred: !m.starred } : m)) }
          : c,
      ),
    )
  }

  function handleTogglePin() {
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConv.id ? { ...c, pinned: !c.pinned } : c)),
    )
  }

  function handleSelectConversation(id) {
    setSelectedId(id)
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c)))
    setActiveView('chats')
  }

  function handleNewChat() {
    const id = `c-new-${Date.now()}`
    const conv = {
      id,
      type: 'GROUP',
      name: `study-room-${conversations.length + 1}`,
      avatar: '⚡',
      grad: 'from-fuchsia-500 to-cyan-400',
      pinned: false,
      unread: 0,
      online: true,
      subtitle: 'Fresh channel • 1 online',
      typingUsers: [],
      members: [{ id: 'me', name: user.displayName, role: user.role, avatar: user.avatar, grad: 'from-lime-400 to-emerald-500', online: true }],
      messages: [],
    }
    setConversations((prev) => [conv, ...prev])
    setSelectedId(id)
    setActiveView('chats')
  }

  function handleStartChatWithContact(contact) {
    const existing = conversations.find((c) => c.type === 'DIRECT' && c.name === contact.name)
    if (existing) {
      handleSelectConversation(existing.id)
      return
    }
    const id = `c-dm-${contact.id}`
    const conv = {
      id,
      type: 'DIRECT',
      name: contact.name,
      avatar: contact.avatar,
      grad: contact.grad,
      pinned: false,
      unread: 0,
      online: contact.online,
      subtitle: contact.status,
      typingUsers: [],
      members: [
        { id: 'me', name: user.displayName, role: user.role, avatar: user.avatar, grad: 'from-lime-400 to-emerald-500', online: true },
        contact,
      ],
      messages: [],
    }
    setConversations((prev) => [conv, ...prev])
    setSelectedId(id)
    setActiveView('chats')
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden" style={{ background: 'var(--bg-app)', color: 'var(--text-primary)' }}>
      <NavRail
        activeView={activeView}
        onSelect={setActiveView}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        user={user}
        isLive={isLive}
      />

      {(activeView === 'chats' || activeView === 'channels') && (
        <>
          <ConversationList
            conversations={conversations}
            selectedId={selectedId}
            onSelect={handleSelectConversation}
            search={search}
            onSearch={setSearch}
            tab={tab}
            onTab={setTab}
            onNewChat={handleNewChat}
            mode={activeView}
            isLive={isLive}
            onOpenAuth={() => setAuthOpen(true)}
          />
          <ChatCanvas
            conversation={selectedConv}
            wallpaper={activeWallpaper}
            wallpaperBlur={wallpaperBlur}
            wallpaperDim={wallpaperDim}
            customWallpaperUrl={customWallpaperUrl}
            bubbleStyle={bubbleStyle}
            density={density}
            showTyping={prefs.typingIndicator}
            showReadReceipts={prefs.readReceipts}
            onSendMessage={handleSendMessage}
            onSendGif={handleSendGif}
            onSendVoice={handleSendVoice}
            onSendImage={handleSendImage}
            onToggleReaction={handleToggleReaction}
            onToggleStar={handleToggleStar}
            onToggleInfo={() => setInfoOpen((o) => !o)}
            infoOpen={infoOpen}
            onOpenWallpaperSettings={() => setActiveView('settings')}
          />
          <AnimatePresence>
            {infoOpen && selectedConv && (
              <InfoDrawer
                conversation={selectedConv}
                onClose={() => setInfoOpen(false)}
                onTogglePin={handleTogglePin}
                wallpaperId={wallpaperId}
                onSelectWallpaper={(id) => {
                  setCustomWallpaperUrl(null)
                  setWallpaperId(id)
                }}
              />
            )}
          </AnimatePresence>
        </>
      )}

      {activeView === 'contacts' && <ContactsView onStartChat={handleStartChatWithContact} />}
      {activeView === 'starred' && <StarredView conversations={conversations} />}
      {activeView === 'media' && <MediaVaultView conversations={conversations} />}
      {activeView === 'notifications' && <NotificationsView />}
      {activeView === 'profile' && <ProfileView user={user} isLive={isLive} />}
      {activeView === 'settings' && (
        <SettingsView
          theme={theme}
          onSetTheme={setTheme}
          accentId={accentId}
          onSetAccent={setAccentId}
          wallpaperId={wallpaperId}
          onSetWallpaper={(id) => {
            setCustomWallpaperUrl(null)
            setWallpaperId(id)
          }}
          customWallpaperUrl={customWallpaperUrl}
          onUploadWallpaper={setCustomWallpaperUrl}
          wallpaperBlur={wallpaperBlur}
          onSetBlur={setWallpaperBlur}
          wallpaperDim={wallpaperDim}
          onSetDim={setWallpaperDim}
          bubbleStyle={bubbleStyle}
          onSetBubbleStyle={setBubbleStyle}
          density={density}
          onSetDensity={setDensity}
          prefs={prefs}
          onUpdatePrefs={(patch) => setPrefs((p) => ({ ...p, ...patch }))}
          isLive={isLive}
          onOpenAuth={() => setAuthOpen(true)}
        />
      )}

      <AnimatePresence>
        {authOpen && (
          <AuthModal
            onClose={() => setAuthOpen(false)}
            onAuthenticated={handleAuthenticated}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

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
import NewChatModal from './components/NewChatModal'
import {
  ContactsView,
  StarredView,
  ProfileView,
} from './components/SideViews'

function formatNow() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function App() {
  const [activeView, setActiveView] = useState('chats')
  const [theme, setTheme] = useState(() => localStorage.getItem('jawais_theme') || 'dark')
  const [accentId, setAccentId] = useState(() => {
    const saved = localStorage.getItem('jawais_accent')
    return ACCENT_THEMES.some((a) => a.id === saved) ? saved : 'sage'
  })
  const [wallpaperId, setWallpaperId] = useState(() => localStorage.getItem('jawais_wp') || 'pure')
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState(null)
  const [wallpaperBlur, setWallpaperBlur] = useState(0)
  const [wallpaperDim, setWallpaperDim] = useState(0)
  const [bubbleStyle, setBubbleStyle] = useState('glass')
  const [density, setDensity] = useState('cozy')
  const [prefs, setPrefs] = useState({
    sounds: true,
    desktopAlerts: true,
    showPreview: true,
    readReceipts: true,
    typingIndicator: true,
    showOnline: true,
  })

  const [user, setUser] = useState(INITIAL_USER)
  const [isLive, setIsLive] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [newChatOpen, setNewChatOpen] = useState(false)
  const stompRef = useRef(null)

  const [conversations, setConversations] = useState(INITIAL_CONVERSATIONS)
  const [selectedId, setSelectedId] = useState(INITIAL_CONVERSATIONS[0].id)
  const [blockedNames, setBlockedNames] = useState([])
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const [infoOpen, setInfoOpen] = useState(false)

  const selectedConv = useMemo(
    () => conversations.find((c) => c.id === selectedId) || conversations[0] || null,
    [conversations, selectedId],
  )
  const activeWallpaper = useMemo(
    () => WALLPAPERS.find((w) => w.id === wallpaperId) || WALLPAPERS[0],
    [wallpaperId],
  )
  const isSelectedBlocked = Boolean(selectedConv && blockedNames.includes(selectedConv.name))

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'light')
    root.classList.add(theme)
    localStorage.setItem('jawais_theme', theme)
  }, [theme])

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

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setAuthOpen(false)
        setNewChatOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => () => stompRef.current?.deactivate(), [])

  function handleAuthenticated(backendUser, orgSlug, token) {
    setUser((prev) => ({
      ...prev,
      id: backendUser.id,
      displayName: backendUser.displayName,
      email: backendUser.email,
      role: backendUser.role,
      orgSlug,
      orgName: orgSlug,
      avatar: backendUser.displayName.slice(0, 2).toUpperCase(),
    }))
    setIsLive(true)
    api.heartbeat().catch(() => {})

    const client = createStompClient(token, () => {
      client.publish({ destination: '/app/presence/heartbeat' })
    })
    client.activate()
    stompRef.current = client
  }

  function handleUpdateProfile(patch) {
    setUser((prev) => ({ ...prev, ...patch }))
  }

  function appendMessage(convId, newMsg) {
    const conv = conversations.find((c) => c.id === convId)
    const isBrowserOnline = typeof navigator === 'undefined' ? true : navigator.onLine
    const isRecipientOnline = Boolean(conv?.online)

    // Presence- & network-aware initial status (just like real WhatsApp):
    // - Browser offline or recipient offline -> 'sent' (full egg, waits for delivery)
    // - Recipient online & active -> skips intermediate stages straight to 'read' (full chick)
    let resolvedStatus = newMsg.status
    if (newMsg.senderId === 'me') {
      if (!isBrowserOnline) {
        resolvedStatus = 'sent'
      } else if (isRecipientOnline) {
        resolvedStatus = prefs.readReceipts ? 'read' : 'delivered'
      } else {
        resolvedStatus = 'sent'
      }
    }

    const msgToAppend = { ...newMsg, status: resolvedStatus }

    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, unread: 0, messages: [...c.messages, msgToAppend] } : c)),
    )

    // If browser comes back online later, promote waiting 'sent' eggs straight to 'delivered' (hatching chick)
    if (newMsg.senderId === 'me' && !isBrowserOnline) {
      const onOnline = () => {
        updateMsgStatus(convId, newMsg.id, isRecipientOnline && prefs.readReceipts ? 'read' : 'delivered')
        window.removeEventListener('online', onOnline)
      }
      window.addEventListener('online', onOnline)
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
    if (!selectedConv) return
    appendMessage(selectedConv.id, {
      id: `m-${Date.now()}`,
      senderId: 'me',
      senderName: user.displayName,
      avatar: user.avatar,
      content,
      time: formatNow(),
      date: 'Today',
      status: 'sent',
      replyTo: replyTo ? { senderName: replyTo.senderName, content: replyTo.content } : undefined,
      reactions: {},
    })
  }

  function handleSendGif(gif) {
    if (!selectedConv) return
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
    if (!selectedConv) return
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
    if (!selectedConv) return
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
    if (!selectedConv) return
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== selectedConv.id) return c
        return {
          ...c,
          messages: c.messages.map((m) => {
            if (m.id !== msgId) return m
            const next = { ...(m.reactions || {}) }
            next[emoji] = (next[emoji] || 0) + 1
            return { ...m, reactions: next }
          }),
        }
      }),
    )
  }

  function handleToggleStar(msgId) {
    if (!selectedConv) return
    setConversations((prev) =>
      prev.map((c) =>
        c.id === selectedConv.id
          ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, starred: !m.starred } : m)) }
          : c,
      ),
    )
  }

  function handleDeleteMessage(msgId, scope) {
    if (!selectedConv) return
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== selectedConv.id) return c
        if (scope === 'everyone') {
          return {
            ...c,
            messages: c.messages.map((m) =>
              m.id === msgId ? { ...m, deletedForEveryone: true, content: '', reactions: {} } : m,
            ),
          }
        }
        return { ...c, messages: c.messages.filter((m) => m.id !== msgId) }
      }),
    )
  }

  function handleClearChat() {
    if (!selectedConv) return
    setConversations((prev) => prev.map((c) => (c.id === selectedConv.id ? { ...c, messages: [] } : c)))
  }

  function handleDeleteChat() {
    if (!selectedConv) return
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== selectedConv.id)
      setSelectedId(next[0]?.id || null)
      return next
    })
  }

  function handleExitGroup() {
    handleDeleteChat()
  }

  function handleToggleBlock() {
    if (!selectedConv) return
    setBlockedNames((prev) =>
      prev.includes(selectedConv.name)
        ? prev.filter((n) => n !== selectedConv.name)
        : [...prev, selectedConv.name],
    )
  }

  function handleTogglePin() {
    if (!selectedConv) return
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConv.id ? { ...c, pinned: !c.pinned } : c)),
    )
  }

  function handleSetMute(duration) {
    if (!selectedConv) return
    let mutedUntil = null
    if (duration === '1h') mutedUntil = Date.now() + 60 * 60 * 1000
    else if (duration === '8h') mutedUntil = Date.now() + 8 * 60 * 60 * 1000
    else if (duration === 'always') mutedUntil = 'always'

    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConv.id ? { ...c, mutedUntil } : c)),
    )
  }

  function handleUpdateGroupPhoto(photoUrl) {
    if (!selectedConv) return
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConv.id ? { ...c, photoUrl } : c)),
    )
  }

  function handleSelectConversation(id) {
    setSelectedId(id)
    setInfoOpen(false)
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c)))
    setActiveView('chats')
  }

  function handleNewChat() {
    setNewChatOpen(true)
  }

  function handleCreateGroup({ name, description, photoUrl, members }) {
    const id = `c-grp-${Date.now()}`
    const formattedName = name ? name.charAt(0).toUpperCase() + name.slice(1) : name
    const conv = {
      id,
      type: 'GROUP',
      name: formattedName,
      description,
      photoUrl,
      avatar: formattedName.slice(0, 2).toUpperCase(),
      grad: '',
      pinned: false,
      unread: 0,
      online: members.some((m) => m.online),
      subtitle: `${members.length + 1} members`,
      typingUsers: [],
      members: [
        { id: 'me', name: user.displayName, role: user.role, avatar: user.avatar, grad: '', online: true },
        ...members,
      ],
      messages: [],
    }
    setConversations((prev) => [conv, ...prev])
    setSelectedId(id)
    setInfoOpen(false)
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
        { id: 'me', name: user.displayName, role: user.role, avatar: user.avatar, grad: '', online: true },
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
          {infoOpen && selectedConv ? (
            <InfoDrawer
              conversation={selectedConv}
              onClose={() => setInfoOpen(false)}
              onTogglePin={handleTogglePin}
              onSetMute={handleSetMute}
              onUpdateGroupPhoto={handleUpdateGroupPhoto}
              wallpaperId={wallpaperId}
              onSelectWallpaper={(id) => {
                setCustomWallpaperUrl(null)
                setWallpaperId(id)
              }}
              onClearChat={handleClearChat}
              onDeleteChat={handleDeleteChat}
              onExitGroup={handleExitGroup}
              isBlocked={isSelectedBlocked}
              onToggleBlock={handleToggleBlock}
            />
          ) : (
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
              isBlocked={isSelectedBlocked}
              onUnblock={handleToggleBlock}
              onSendMessage={handleSendMessage}
              onSendGif={handleSendGif}
              onSendVoice={handleSendVoice}
              onSendImage={handleSendImage}
              onToggleReaction={handleToggleReaction}
              onToggleStar={handleToggleStar}
              onDeleteMessage={handleDeleteMessage}
              onToggleInfo={() => setInfoOpen(true)}
              onTogglePin={handleTogglePin}
              onSetMute={handleSetMute}
              onClearChat={handleClearChat}
              onDeleteChat={handleDeleteChat}
              onExitGroup={handleExitGroup}
              onToggleBlock={handleToggleBlock}
              onOpenWallpaperSettings={() => setActiveView('settings')}
            />
          )}
        </>
      )}

      {activeView === 'contacts' && <ContactsView onStartChat={handleStartChatWithContact} />}
      {activeView === 'starred' && <StarredView conversations={conversations} />}
      {activeView === 'profile' && (
        <ProfileView user={user} isLive={isLive} onUpdateProfile={handleUpdateProfile} />
      )}
      {activeView === 'settings' && (
        <SettingsView
          user={user}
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
          blockedNames={blockedNames}
          onUnblockName={(name) => setBlockedNames((prev) => prev.filter((n) => n !== name))}
          isLive={isLive}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenProfile={() => setActiveView('profile')}
        />
      )}

      <AnimatePresence>
        {authOpen && (
          <AuthModal
            onClose={() => setAuthOpen(false)}
            onAuthenticated={handleAuthenticated}
          />
        )}
        {newChatOpen && (
          <NewChatModal
            onClose={() => setNewChatOpen(false)}
            onStartDm={handleStartChatWithContact}
            onCreateGroup={handleCreateGroup}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

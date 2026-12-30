import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { AnimatePresence } from 'framer-motion'
import { ACCENT_THEMES, WALLPAPERS } from './data/mockData'
import { createStompClient, api, getSavedToken, saveToken } from './lib/api'
import AuthPage from './components/AuthPage'
import NavRail from './components/NavRail'
import ConversationList from './components/ConversationList'
import ChatCanvas from './components/ChatCanvas'
import InfoDrawer from './components/InfoDrawer'
import SettingsView from './components/SettingsView'
import NewChatModal from './components/NewChatModal'
import AdminView from './components/AdminView'
import { ContactsView, StarredView, ProfileView } from './components/SideViews'

function formatTime(isoOrNow) {
  const date = isoOrNow ? new Date(isoOrNow) : new Date()
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function initials(name) {
  if (!name) return 'U'
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

function mapMessageFromApi(msg, currentUserId) {
  return {
    id: msg.id,
    senderId: msg.senderId === currentUserId ? 'me' : msg.senderId,
    senderName: msg.senderName,
    avatar: initials(msg.senderName),
    content: msg.content,
    time: formatTime(msg.createdAt),
    date: 'Today',
    status: 'delivered',
    reactions: {},
  }
}

export default function App() {
  const [booting, setBooting] = useState(true)
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [contacts, setContacts] = useState([])
  const [onlineIds, setOnlineIds] = useState(new Set())

  const [activeView, setActiveView] = useState('chats')
  const [theme, setTheme] = useState(() => localStorage.getItem('jawais_theme') || 'dark')
  const [wargTheme, setWargTheme] = useState(() => localStorage.getItem('warg_theme_enabled') !== 'false')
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

  const [conversations, setConversations] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [drafts, setDrafts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('warg_drafts') || '{}')
    } catch {
      return {}
    }
  })
  const [blockedNames, setBlockedNames] = useState([])
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const [infoOpen, setInfoOpen] = useState(false)
  const [newChatOpen, setNewChatOpen] = useState(false)

  const stompRef = useRef(null)
  const subRef = useRef(null)
  const readSubRef = useRef(null)
  const [stompConnected, setStompConnected] = useState(false)

  const selectedConv = useMemo(
    () => conversations.find((c) => c.id === selectedId) || null,
    [conversations, selectedId],
  )
  const activeWallpaper = useMemo(
    () => WALLPAPERS.find((w) => w.id === wallpaperId) || WALLPAPERS[0],
    [wallpaperId],
  )
  const isSelectedBlocked = Boolean(selectedConv && blockedNames.includes(selectedConv.name))

  // Apply Dark / Light + WARG Signature Theme
  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'light', 'warg-theme')
    root.classList.add(theme)
    if (wargTheme) {
      root.classList.add('warg-theme')
      root.style.removeProperty('--accent')
      root.style.removeProperty('--accent-rgb')
      root.style.removeProperty('--accent-ink')
    }
    localStorage.setItem('jawais_theme', theme)
    localStorage.setItem('warg_theme_enabled', String(wargTheme))
  }, [theme, wargTheme])

  // Apply custom Accent color only when WARG signature theme is off
  useEffect(() => {
    if (wargTheme) return
    const accent = ACCENT_THEMES.find((a) => a.id === accentId) || ACCENT_THEMES[0]
    const root = document.documentElement
    root.style.setProperty('--accent', accent.hex)
    root.style.setProperty('--accent-rgb', accent.rgb)
    root.style.setProperty('--accent-ink', accent.ink)
    localStorage.setItem('jawais_accent', accentId)
  }, [accentId, wargTheme])

  useEffect(() => {
    localStorage.setItem('jawais_wp', wallpaperId)
  }, [wallpaperId])

  useEffect(() => {
    localStorage.setItem('warg_drafts', JSON.stringify(drafts))
  }, [drafts])

  const handleDraftChange = useCallback((convId, value) => {
    setDrafts((prev) => {
      if (!value) {
        if (!(convId in prev)) return prev
        const next = { ...prev }
        delete next[convId]
        return next
      }
      return { ...prev, [convId]: value }
    })
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setNewChatOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Load real workspace users, conversations, and Redis online presence
  const loadWorkspace = useCallback(async (me, activeToken) => {
    const [usersList, convList, onlineList] = await Promise.all([
      api.listUsers().catch(() => []),
      api.listConversations().catch(() => []),
      api.onlineUsers().catch(() => []),
    ])

    const onlineSet = new Set(onlineList)
    setOnlineIds(onlineSet)

    const mappedContacts = usersList
      .filter((u) => u.id !== me.id)
      .map((u) => ({
        id: u.id,
        name: u.displayName,
        email: u.email,
        role: u.role,
        avatar: initials(u.displayName),
        grad: '',
        online: onlineSet.has(u.id),
        status: onlineSet.has(u.id) ? 'Online' : 'Offline',
      }))
    setContacts(mappedContacts)

    const mappedConvs = convList.map((c) => {
      const otherMemberIds = (c.memberIds || []).filter((id) => id !== me.id)
      const otherContact =
        c.type === 'DIRECT'
          ? mappedContacts.find((u) => otherMemberIds.includes(u.id))
          : null
      const displayName =
        c.type === 'GROUP'
          ? c.name || 'Group'
          : otherContact?.name || 'Direct chat'
      const convMembers =
        c.type === 'GROUP'
          ? [
              { id: 'me', name: me.displayName, role: me.role, avatar: initials(me.displayName), online: true },
              ...mappedContacts.filter((u) => otherMemberIds.includes(u.id)),
            ]
          : [
              { id: 'me', name: me.displayName, role: me.role, avatar: initials(me.displayName), online: true },
              ...(otherContact ? [otherContact] : []),
            ]
      const isOnline =
        c.type === 'GROUP'
          ? otherMemberIds.some((id) => onlineSet.has(id))
          : Boolean(otherContact && onlineSet.has(otherContact.id))

      return {
        id: c.id,
        type: c.type,
        name: displayName,
        readOnly: Boolean(c.readOnly),
        otherUserId: otherContact?.id || null,
        memberIds: c.memberIds || [],
        avatar: initials(displayName),
        grad: '',
        pinned: false,
        unread: 0,
        online: isOnline,
        subtitle: c.type === 'GROUP' ? `${convMembers.length} members` : isOnline ? 'Online' : 'Offline',
        typingUsers: [],
        members: convMembers,
        messages: [],
      }
    })
    // Keep only the first/most-recent conversation entry per DIRECT partner to prevent duplicate sidebar rows
    const seenDirectPartners = new Set()
    const dedupedConvs = mappedConvs.filter((conv) => {
      if (conv.type !== 'DIRECT' || !conv.otherUserId) return true
      if (seenDirectPartners.has(conv.otherUserId)) return false
      seenDirectPartners.add(conv.otherUserId)
      return true
    })

    setConversations(dedupedConvs)
    setSelectedId((prev) => prev || dedupedConvs[0]?.id || null)

    // Keep Redis presence heartbeat alive + track WebSocket connection state
    api.heartbeat().catch(() => {})
    if (stompRef.current) stompRef.current.deactivate()
    setStompConnected(false)
    const client = createStompClient(activeToken, () => {
      setStompConnected(true)
      client.publish({ destination: '/app/presence/heartbeat' })
    })
    client.onDisconnect = () => setStompConnected(false)
    client.activate()
    stompRef.current = client
  }, [])

  // Restore saved session automatically on page reload (keeps user logged in)
  useEffect(() => {
    const saved = getSavedToken()
    if (!saved) {
      setBooting(false)
      return
    }
    api
      .me()
      .then((me) => {
        const orgSlug = localStorage.getItem('jawais_org_slug') || ''
        const profileOverrides = JSON.parse(localStorage.getItem(`jawais_profile_${me.id}`) || '{}')
        const fullUser = {
          ...me,
          orgSlug,
          orgName: orgSlug,
          avatar: initials(profileOverrides.displayName || me.displayName),
          ...profileOverrides,
        }
        setUser(fullUser)
        setToken(saved)
        return loadWorkspace(fullUser, saved)
      })
      .catch(() => {
        saveToken(null)
      })
      .finally(() => setBooting(false))
  }, [loadWorkspace])

  // Helper to mark a specific user online instantaneously (on message/read receipt)
  const markUserOnlineInstant = useCallback((targetUserId) => {
    if (!targetUserId) return
    setOnlineIds((prev) => {
      if (prev.has(targetUserId)) return prev
      const next = new Set(prev)
      next.add(targetUserId)
      return next
    })
    setContacts((prev) =>
      prev.map((c) => (c.id === targetUserId ? { ...c, online: true, status: 'Online' } : c)),
    )
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.type === 'DIRECT' && conv.otherUserId === targetUserId) {
          return { ...conv, online: true, subtitle: 'Online' }
        }
        if ((conv.memberIds || []).includes(targetUserId)) {
          return { ...conv, online: true }
        }
        return conv
      }),
    )
  }, [])

  // Real-time presence sync (heartbeat + pull every 3s, plus instant on tab focus / visibility)
  useEffect(() => {
    if (!user) return
    let active = true

    const syncPresence = async () => {
      try {
        await api.heartbeat()
        const onlineList = await api.onlineUsers()
        if (!active) return
        const onlineSet = new Set(onlineList)
        setOnlineIds(onlineSet)
        setContacts((prev) =>
          prev.map((c) => ({
            ...c,
            online: onlineSet.has(c.id),
            status: onlineSet.has(c.id) ? 'Online' : 'Offline',
          })),
        )
        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.type === 'DIRECT' && conv.otherUserId) {
              const online = onlineSet.has(conv.otherUserId)
              return { ...conv, online, subtitle: online ? 'Online' : 'Offline' }
            }
            const otherOnline = (conv.memberIds || []).some((id) => id !== user.id && onlineSet.has(id))
            return { ...conv, online: otherOnline }
          }),
        )
      } catch {
        // Ignore transient network hiccup
      }
    }

    syncPresence()
    const interval = setInterval(syncPresence, 3000)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncPresence()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', syncPresence)

    return () => {
      active = false
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', syncPresence)
    }
  }, [user])

  // Load real message history from Postgres + emit read receipt when opening a chat
  useEffect(() => {
    if (!user || !selectedId) return
    let cancelled = false

    api
      .getMessages(selectedId, null, 50)
      .then((page) => {
        if (cancelled) return
        const ordered = [...(page.messages || [])].reverse().map((m) => mapMessageFromApi(m, user.id))
        setConversations((prev) =>
          prev.map((c) => (c.id === selectedId ? { ...c, messages: ordered } : c)),
        )
        // Acknowledge the latest incoming message so the sender sees blue ticks live
        const latestIncoming = [...ordered].reverse().find((m) => m.senderId !== 'me')
        if (latestIncoming && stompRef.current?.connected) {
          stompRef.current.publish({
            destination: `/app/conversations/${selectedId}/read`,
            body: JSON.stringify({ messageId: latestIncoming.id }),
          })
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [user, selectedId, token])

  // Subscribe to live STOMP messages + live read receipts (runs once WS connects AND on chat switch)
  useEffect(() => {
    if (!user || !selectedId || !stompConnected || !stompRef.current?.connected) return
    const client = stompRef.current

    subRef.current?.unsubscribe()
    readSubRef.current?.unsubscribe()

    subRef.current = client.subscribe(`/topic/conversations/${selectedId}`, (frame) => {
      try {
        const incoming = JSON.parse(frame.body)
        const mapped = mapMessageFromApi(incoming, user.id)
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id !== selectedId) return c
            if (c.messages.some((m) => m.id === mapped.id)) return c
            return { ...c, messages: [...c.messages, mapped] }
          }),
        )
        // Immediately mark sender online & send read receipt if message is from someone else
        if (mapped.senderId !== 'me') {
          markUserOnlineInstant(mapped.senderId)
          if (client.connected) {
            client.publish({
              destination: `/app/conversations/${selectedId}/read`,
              body: JSON.stringify({ messageId: mapped.id }),
            })
          }
        }
      } catch {
        // Ignore malformed frame
      }
    })

    readSubRef.current = client.subscribe(`/topic/conversations/${selectedId}/read`, (frame) => {
      try {
        const evt = JSON.parse(frame.body)
        if (evt.userId === user.id) return
        markUserOnlineInstant(evt.userId)
        setConversations((prev) =>
          prev.map((c) =>
            c.id === selectedId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.senderId === 'me' ? { ...m, status: 'read' } : m,
                  ),
                }
              : c,
          ),
        )
      } catch {
        // Ignore malformed frame
      }
    })

    return () => {
      subRef.current?.unsubscribe()
      readSubRef.current?.unsubscribe()
    }
  }, [user, selectedId, stompConnected])

  useEffect(() => () => stompRef.current?.deactivate(), [])

  async function handleAuthenticated(backendUser, orgSlug, accessToken) {
    const profileOverrides = JSON.parse(localStorage.getItem(`jawais_profile_${backendUser.id}`) || '{}')
    const fullUser = {
      ...backendUser,
      orgSlug,
      orgName: orgSlug,
      avatar: initials(profileOverrides.displayName || backendUser.displayName),
      ...profileOverrides,
    }
    setUser(fullUser)
    setToken(accessToken)
    await loadWorkspace(fullUser, accessToken)
  }

  function handleLogout() {
    stompRef.current?.deactivate()
    stompRef.current = null
    saveToken(null)
    setUser(null)
    setToken(null)
    setConversations([])
    setContacts([])
    setSelectedId(null)
    setActiveView('chats')
  }

  function handleUpdateProfile(patch) {
    setUser((prev) => {
      if (!prev) return prev
      const next = { ...prev, ...patch }
      localStorage.setItem(
        `jawais_profile_${prev.id}`,
        JSON.stringify({
          displayName: next.displayName,
          avatar: next.avatar,
          bio: next.bio,
          statusText: next.statusText,
          photoUrl: next.photoUrl,
        }),
      )
      return next
    })
  }

  async function handleSendMessage(content) {
    if (!selectedConv || !user) return
    handleDraftChange(selectedConv.id, '')
    try {
      const saved = await api.sendMessage(selectedConv.id, content)
      const mapped = mapMessageFromApi(saved, user.id)
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== selectedConv.id) return c
          if (c.messages.some((m) => m.id === mapped.id)) return c
          return { ...c, unread: 0, messages: [...c.messages, mapped] }
        }),
      )
    } catch {
      // Surface only when needed
    }
  }

  function handleSendGif(gif) {
    handleSendMessage(gif.url || gif.title)
  }

  function handleSendVoice() {
    handleSendMessage('🎤 Voice note')
  }

  function handleSendImage(imageTitle) {
    handleSendMessage(`🖼️ ${imageTitle}`)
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

  async function handleStartChatWithContact(contact) {
    const existing = conversations.find((c) => c.type === 'DIRECT' && c.name === contact.name)
    if (existing) {
      handleSelectConversation(existing.id)
      return
    }
    try {
      const created = await api.createConversation({
        type: 'DIRECT',
        memberIds: [contact.id],
      })
      const conv = {
        id: created.id,
        type: 'DIRECT',
        name: contact.name,
        otherUserId: contact.id,
        memberIds: [user.id, contact.id],
        avatar: contact.avatar,
        grad: '',
        pinned: false,
        unread: 0,
        online: onlineIds.has(contact.id),
        subtitle: onlineIds.has(contact.id) ? 'Online' : 'Offline',
        typingUsers: [],
        members: [
          { id: 'me', name: user.displayName, role: user.role, avatar: user.avatar, online: true },
          contact,
        ],
        messages: [],
      }
      setConversations((prev) => [conv, ...prev])
      setSelectedId(conv.id)
      setInfoOpen(false)
      setActiveView('chats')
    } catch {
      // Ignore
    }
  }

  async function handleCreateGroup({ name, description, photoUrl, members }) {
    const formattedName = name ? name.charAt(0).toUpperCase() + name.slice(1) : name
    try {
      const created = await api.createConversation({
        type: 'GROUP',
        name: formattedName,
        memberIds: members.map((m) => m.id),
      })
      const conv = {
        id: created.id,
        type: 'GROUP',
        name: formattedName,
        description,
        photoUrl,
        avatar: initials(formattedName),
        grad: '',
        pinned: false,
        unread: 0,
        online: members.some((m) => onlineIds.has(m.id)),
        subtitle: `${members.length + 1} members`,
        typingUsers: [],
        members: [
          { id: 'me', name: user.displayName, role: 'ADMIN', avatar: user.avatar, online: true },
          ...members,
        ],
        messages: [],
      }
      setConversations((prev) => [conv, ...prev])
      setSelectedId(conv.id)
      setInfoOpen(false)
      setActiveView('chats')
    } catch {
      // Ignore
    }
  }

  // Loading splash while restoring saved JWT session
  if (booting) {
    return (
      <div
        className="flex h-screen w-screen items-center justify-center"
        style={{ background: '#090a0d', color: '#c9a96e' }}
      >
        <div
          className="flex h-12 w-12 items-center justify-center rounded-2xl border text-xl font-bold animate-pulse"
          style={{ borderColor: 'rgba(201,169,110,0.5)', fontFamily: "'Cinzel', Georgia, serif" }}
        >
          W
        </div>
      </div>
    )
  }

  // Strict first-time full-page registration / sign-in gate (no app chrome behind it)
  if (!user) {
    return <AuthPage onAuthenticated={handleAuthenticated} />
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden" style={{ background: 'var(--bg-app)', color: 'var(--text-primary)' }}>
      <NavRail
        activeView={activeView}
        onSelect={setActiveView}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        user={user}
        isLive={true}
      />

      {(activeView === 'chats' || activeView === 'channels') && (
        <>
          <ConversationList
            conversations={conversations}
            drafts={drafts}
            selectedId={selectedId}
            onSelect={handleSelectConversation}
            search={search}
            onSearch={setSearch}
            tab={tab}
            onTab={setTab}
            onNewChat={() => setNewChatOpen(true)}
            mode={activeView}
            isLive={true}
            onOpenAuth={() => {}}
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
              onExitGroup={handleDeleteChat}
              isBlocked={isSelectedBlocked}
              onToggleBlock={handleToggleBlock}
            />
          ) : (
            <ChatCanvas
              conversation={selectedConv}
              draftValue={selectedConv ? drafts[selectedConv.id] || '' : ''}
              onDraftChange={(val) => selectedConv && handleDraftChange(selectedConv.id, val)}
              wallpaper={activeWallpaper}
              wallpaperBlur={wallpaperBlur}
              wallpaperDim={wallpaperDim}
              customWallpaperUrl={customWallpaperUrl}
              bubbleStyle={bubbleStyle}
              density={density}
              showTyping={prefs.typingIndicator}
              showReadReceipts={prefs.readReceipts}
              userRole={user.role}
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
              onExitGroup={handleDeleteChat}
              onToggleBlock={handleToggleBlock}
              onOpenWallpaperSettings={() => setActiveView('settings')}
            />
          )}
        </>
      )}

      {activeView === 'contacts' && (
        <ContactsView contacts={contacts} onStartChat={handleStartChatWithContact} />
      )}
      {activeView === 'starred' && <StarredView conversations={conversations} />}
      {activeView === 'admin' && user.role === 'ADMIN' && (
        <AdminView
          user={user}
          contacts={contacts}
          conversations={conversations}
          onRefresh={() => loadWorkspace(user, token)}
        />
      )}
      {activeView === 'profile' && (
        <ProfileView user={user} onUpdateProfile={handleUpdateProfile} onLogout={handleLogout} />
      )}
      {activeView === 'settings' && (
        <SettingsView
          user={user}
          theme={theme}
          onSetTheme={setTheme}
          wargTheme={wargTheme}
          onSetWargTheme={setWargTheme}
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
          onOpenProfile={() => setActiveView('profile')}
          onLogout={handleLogout}
        />
      )}

      <AnimatePresence>
        {newChatOpen && (
          <NewChatModal
            contacts={contacts}
            onClose={() => setNewChatOpen(false)}
            onStartDm={handleStartChatWithContact}
            onCreateGroup={handleCreateGroup}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

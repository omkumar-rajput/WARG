import { Client } from '@stomp/stompjs'

const TOKEN_KEY = 'jawais_token'
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export function getSavedToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function saveToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request(path, options = {}) {
  const token = getSavedToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  const text = await res.text()
  const data = text ? JSON.parse(text) : null
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`)
  }
  return data
}

export const api = {
  createOrg: (name, slug) =>
    request('/api/organizations', { method: 'POST', body: JSON.stringify({ name, slug }) }),
  sendOtp: (payload) =>
    request('/api/auth/otp/send', { method: 'POST', body: JSON.stringify(payload) }),
  sendOrgOtp: (payload) =>
    request('/api/auth/otp/send-org', { method: 'POST', body: JSON.stringify(payload) }),
  foundWorkspace: (payload) =>
    request('/api/auth/found-workspace', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  sendResetOtp: (payload) =>
    request('/api/auth/otp/send-reset', { method: 'POST', body: JSON.stringify(payload) }),
  resetPassword: (payload) =>
    request('/api/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/users/me'),
  listUsers: () => request('/api/users'),
  listConversations: () => request('/api/conversations'),
  createConversation: (payload) =>
    request('/api/conversations', { method: 'POST', body: JSON.stringify(payload) }),
  getMessages: (conversationId, cursor = null, limit = 30) => {
    const params = new URLSearchParams({ limit: String(limit) })
    if (cursor) params.set('cursor', cursor)
    return request(`/api/conversations/${conversationId}/messages?${params}`)
  },
  sendMessage: (conversationId, content, clientMsgId = null) =>
    request(`/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(clientMsgId ? { content, clientMsgId } : { content }),
    }),
  sendMedia: async (conversationId, { file, type, label, durationMs, clientMsgId }) => {
    const token = getSavedToken()
    const form = new FormData()
    form.append('file', file)
    form.append('type', type)
    if (label) form.append('label', label)
    if (durationMs != null) form.append('durationMs', String(Math.round(durationMs)))
    if (clientMsgId) form.append('clientMsgId', clientMsgId)
    const res = await fetch(`${API_BASE}/api/conversations/${conversationId}/messages/media`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    })
    const text = await res.text()
    const data = text ? JSON.parse(text) : null
    if (!res.ok) {
      throw new Error(data?.error || `Media upload failed (${res.status})`)
    }
    return data
  },
  fetchMediaBlob: async (path) => {
    const token = getSavedToken()
    const url = path.startsWith('http') ? path : `${API_BASE}${path}`
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) throw new Error(`Media load failed (${res.status})`)
    return res.blob()
  },
  sendTyping: (conversationId, typing) =>
    request(`/api/conversations/${conversationId}/typing`, {
      method: 'POST',
      body: JSON.stringify({ typing: Boolean(typing) }),
    }),
  heartbeat: () => request('/api/presence/heartbeat', { method: 'POST' }),
  offline: () => request('/api/presence/offline', { method: 'POST' }),
  offlineBeacon: () => {
    const token = getSavedToken()
    if (!token) return
    try {
      fetch(`${API_BASE}/api/presence/offline`, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }).catch(() => {})
    } catch {
      // Ignore during page unload
    }
  },
  onlineUsers: () => request('/api/presence/online'),
  getCallPermissions: () => request('/api/call-permissions'),
  updateCallPolicy: (policy) =>
    request('/api/call-permissions/policy', { method: 'PUT', body: JSON.stringify({ policy }) }),
  grantCallPermission: (userId) =>
    request(`/api/call-permissions/${userId}`, { method: 'POST' }),
  revokeCallPermission: (userId) =>
    request(`/api/call-permissions/${userId}`, { method: 'DELETE' }),
  requestCallPermission: (userId) =>
    request(`/api/call-permissions/${userId}/request`, { method: 'POST' }),
  adminWorkspace: () => request('/api/admin/workspace'),
  adminRotateInvite: () => request('/api/admin/workspace/rotate-invite', { method: 'POST' }),
  adminUpdateRole: (userId, role) =>
    request(`/api/admin/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  adminRemoveMember: (userId) =>
    request(`/api/admin/users/${userId}`, { method: 'DELETE' }),
  adminToggleAnnouncement: (conversationId, readOnly) =>
    request(`/api/admin/conversations/${conversationId}/announcement`, {
      method: 'POST',
      body: JSON.stringify({ readOnly }),
    }),
}

export function createStompClient(token, { onConnect, onDisconnect, onError } = {}) {
  const explicitWs = import.meta.env.VITE_WS_URL
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const brokerURL = explicitWs || `${protocol}//${window.location.host}/ws`
  const client = new Client({
    brokerURL,
    connectHeaders: { Authorization: `Bearer ${token}` },
    // Fast 4s bidirectional heartbeats catch locked phones & dead sockets quickly
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000,
    reconnectDelay: 1000,
    connectionTimeout: 8000,
    onConnect,
    onDisconnect,
    onWebSocketClose: () => onDisconnect?.(),
    onStompError: (frame) => onError?.(frame.headers?.message || 'STOMP error'),
  })
  return client
}

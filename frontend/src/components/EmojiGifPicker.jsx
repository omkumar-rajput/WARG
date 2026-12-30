import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import EmojiPicker, { EmojiStyle, Theme } from 'emoji-picker-react'
import { Search, KeyRound } from 'lucide-react'

const STORAGE_KEY = 'jawais_tenor_key'

function getTenorKey() {
  return import.meta.env.VITE_TENOR_API_KEY || localStorage.getItem(STORAGE_KEY) || ''
}

export default function EmojiGifPicker({ onPickEmoji, onPickGif, onClose, theme = 'dark' }) {
  const [tab, setTab] = useState('emoji')
  const [apiKey, setApiKey] = useState(getTenorKey)
  const [keyInput, setKeyInput] = useState('')
  const [query, setQuery] = useState('')
  const [gifs, setGifs] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (tab !== 'gif' || !apiKey) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        const endpoint = query.trim()
          ? `https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(query.trim())}&key=${encodeURIComponent(apiKey)}&client_key=jawais_chat&limit=20&media_filter=tinygif,gif`
          : `https://tenor.googleapis.com/v2/featured?key=${encodeURIComponent(apiKey)}&client_key=jawais_chat&limit=20&media_filter=tinygif,gif`
        const res = await fetch(endpoint, { signal: controller.signal })
        const data = await res.json()
        if (!res.ok) {
          throw new Error(data?.error?.message || `Tenor API error (${res.status})`)
        }
        const parsed = (data.results || [])
          .map((item) => ({
            id: item.id,
            title: item.content_description || 'GIF',
            preview: item.media_formats?.tinygif?.url || item.media_formats?.gif?.url,
            url: item.media_formats?.gif?.url || item.media_formats?.tinygif?.url,
          }))
          .filter((g) => g.url)
        setGifs(parsed)
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message || 'Failed to load GIFs')
      } finally {
        setLoading(false)
      }
    }, 280)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [tab, query, apiKey])

  function handleSaveKey(e) {
    e.preventDefault()
    const trimmed = keyInput.trim()
    if (!trimmed) return
    localStorage.setItem(STORAGE_KEY, trimmed)
    setApiKey(trimmed)
    setKeyInput('')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      transition={{ duration: 0.16 }}
      className="absolute bottom-16 left-2 z-40 w-[min(356px,calc(100vw-16px))] overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-2xl"
      style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
    >
      {/* Header tabs */}
      <div className="flex items-center justify-between border-b px-2.5 py-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex gap-1">
          {[
            { id: 'emoji', label: 'Emojis' },
            { id: 'gif', label: 'GIFs' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
              style={{
                background: tab === t.id ? 'rgb(var(--accent-rgb) / 0.16)' : 'transparent',
                color: tab === t.id ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-2 py-1 text-[11px] font-semibold opacity-60 hover:opacity-100 cursor-pointer"
        >
          Close
        </button>
      </div>

      {tab === 'emoji' ? (
        <EmojiPicker
          emojiStyle={EmojiStyle.GOOGLE}
          theme={theme === 'light' ? Theme.LIGHT : Theme.DARK}
          onEmojiClick={(emojiData) => onPickEmoji(emojiData.emoji)}
          width="100%"
          height={380}
          lazyLoadEmojis
          searchPlaceHolder="Search Google emojis..."
          previewConfig={{ showPreview: false }}
        />
      ) : (
        <div className="h-[380px] flex flex-col">
          {!apiKey ? (
            <div className="flex flex-1 flex-col items-center justify-center p-5 text-center">
              <KeyRound className="h-8 w-8 mb-2" style={{ color: 'var(--accent)' }} />
              <p className="text-sm font-semibold mb-1">Connect Google Tenor GIFs</p>
              <p className="text-xs mb-4 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Paste a free Google Tenor API v2 key to search all live Gboard GIFs. (You can also set{' '}
                <code className="font-mono text-[11px]">VITE_TENOR_API_KEY</code> in{' '}
                <code className="font-mono text-[11px]">frontend/.env</code>.)
              </p>
              <form onSubmit={handleSaveKey} className="w-full space-y-2">
                <input
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="Paste Tenor API v2 key..."
                  className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                />
                <button
                  type="submit"
                  className="w-full rounded-xl py-2 text-xs font-semibold cursor-pointer"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  Save & Load GIFs
                </button>
              </form>
              <a
                href="https://developers.google.com/tenor/guides/quickstart"
                target="_blank"
                rel="noreferrer"
                className="mt-3 text-[11px] underline opacity-75 hover:opacity-100"
              >
                Get a free Tenor key →
              </a>
            </div>
          ) : (
            <>
              <div className="p-2.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <div
                  className="flex items-center gap-2 rounded-xl border px-2.5 py-1.5"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                >
                  <Search className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search Tenor GIFs..."
                    className="w-full bg-transparent text-xs outline-none"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-2">
                {loading && (
                  <p className="py-10 text-center text-xs opacity-60">Loading GIFs...</p>
                )}
                {error && (
                  <div className="p-3 text-center">
                    <p className="text-xs text-rose-400 mb-2">{error}</p>
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.removeItem(STORAGE_KEY)
                        setApiKey('')
                      }}
                      className="text-xs underline opacity-75 cursor-pointer"
                    >
                      Change API key
                    </button>
                  </div>
                )}
                {!loading && !error && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {gifs.map((gif) => (
                      <button
                        key={gif.id}
                        type="button"
                        onClick={() => onPickGif(gif)}
                        className="overflow-hidden rounded-xl border hover:opacity-90 cursor-pointer"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <img
                          src={gif.preview}
                          alt={gif.title}
                          loading="lazy"
                          className="h-28 w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </motion.div>
  )
}

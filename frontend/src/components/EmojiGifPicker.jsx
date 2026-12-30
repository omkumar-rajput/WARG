import { useState } from 'react'
import { motion } from 'framer-motion'
import { EMOJI_CATEGORIES, GIF_PACK } from '../data/mockData'

export default function EmojiGifPicker({ onPickEmoji, onPickGif, onClose }) {
  const [tab, setTab] = useState('emoji')

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      className="absolute bottom-20 left-4 z-40 w-[330px] overflow-hidden rounded-3xl border shadow-2xl backdrop-blur-2xl"
      style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)' }}
    >
      <div className="flex items-center justify-between border-b p-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex gap-1">
          {['emoji', 'gif'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="relative rounded-xl px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
              style={{ color: tab === t ? 'var(--accent-ink)' : 'var(--text-secondary)' }}
            >
              {tab === t && (
                <motion.div
                  layoutId="picker-tab"
                  className="absolute inset-0 rounded-xl"
                  style={{ background: 'var(--accent)' }}
                />
              )}
              <span className="relative z-10">{t === 'emoji' ? 'Emojis' : 'GIFs'}</span>
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          className="rounded-lg px-2 py-1 text-xs font-semibold hover:opacity-100 opacity-60 cursor-pointer"
        >
          ESC
        </button>
      </div>

      <div className="max-h-[280px] overflow-y-auto p-3">
        {tab === 'emoji' ? (
          <div className="space-y-3">
            {EMOJI_CATEGORIES.map((cat) => (
              <div key={cat.label}>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                  {cat.label}
                </p>
                <div className="grid grid-cols-8 gap-1">
                  {cat.items.map((emoji) => (
                    <motion.button
                      key={emoji}
                      whileHover={{ scale: 1.32 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => onPickEmoji(emoji)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-lg hover:bg-white/10 cursor-pointer"
                    >
                      {emoji}
                    </motion.button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {GIF_PACK.map((gif) => (
              <motion.button
                key={gif.id}
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onPickGif(gif)}
                className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${gif.gradient} p-3 text-left text-[#09090b] shadow-lg cursor-pointer`}
              >
                <div className="text-2xl mb-1">{gif.emoji}</div>
                <div className="text-xs font-extrabold tracking-tight">{gif.title}</div>
                <div className="text-[10px] font-semibold opacity-75">{gif.subtitle}</div>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}

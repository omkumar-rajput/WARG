import { useState, useEffect, useRef } from 'react'
import { Play, Pause, Download, X, Image as ImageIcon } from 'lucide-react'
import { fetchMediaObjectUrl, formatDurationMs } from '../lib/mediaUtils'

const WAVE_BARS = [28, 52, 78, 42, 92, 60, 100, 56, 38, 72, 88, 48, 66, 34, 82, 58, 40, 74, 62, 44, 86, 54, 36, 68]
const SPEEDS = [1, 1.5, 2]

export function ImageMessageBubble({ msg, onOpenLightbox }) {
  const [src, setSrc] = useState(msg.localUrl || null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (msg.localUrl) {
      setSrc(msg.localUrl)
      return
    }
    if (!msg.mediaUrl) return
    let active = true
    fetchMediaObjectUrl(msg.mediaUrl)
      .then((url) => {
        if (active) setSrc(url)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [msg.localUrl, msg.mediaUrl])

  if (failed) {
    return (
      <div className="mb-1 flex h-32 w-56 flex-col items-center justify-center rounded-xl bg-black/20 text-xs opacity-70">
        <ImageIcon className="mb-1 h-6 w-6" />
        <span>Image unavailable</span>
      </div>
    )
  }

  if (!src) {
    return (
      <div className="mb-1 h-44 w-56 animate-pulse rounded-xl bg-black/15" />
    )
  }

  return (
    <button
      type="button"
      onClick={() => onOpenLightbox?.({ url: src, title: msg.content || 'Photo' })}
      className="group relative mb-1 block overflow-hidden rounded-xl cursor-pointer focus:outline-none"
    >
      <img
        src={src}
        alt={msg.content || 'Photo'}
        className="max-h-72 min-h-[120px] w-full min-w-[180px] max-w-[290px] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
      {msg.status === 'sending' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/35 backdrop-blur-[2px]">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        </div>
      )}
    </button>
  )
}

export function VoiceNoteBubble({ msg, isMe }) {
  const audioRef = useRef(null)
  const [src, setSrc] = useState(msg.localUrl || null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentMs, setCurrentMs] = useState(0)
  const [durationMs, setDurationMs] = useState(msg.mediaDurationMs || 0)
  const [speedIdx, setSpeedIdx] = useState(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (msg.localUrl) {
      setSrc(msg.localUrl)
      return
    }
    if (!msg.mediaUrl) return
    let active = true
    setLoading(true)
    fetchMediaObjectUrl(msg.mediaUrl)
      .then((url) => {
        if (active) setSrc(url)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [msg.localUrl, msg.mediaUrl])

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEEDS[speedIdx]
    }
  }, [speedIdx, src])

  async function togglePlay(e) {
    e.stopPropagation()
    const el = audioRef.current
    if (!el || !src) return
    if (playing) {
      el.pause()
      setPlaying(false)
    } else {
      try {
        await el.play()
        setPlaying(true)
      } catch {}
    }
  }

  function handleSeek(idx, e) {
    e.stopPropagation()
    const el = audioRef.current
    if (!el || !el.duration || !Number.isFinite(el.duration)) return
    const ratio = (idx + 0.5) / WAVE_BARS.length
    el.currentTime = ratio * el.duration
    setProgress(ratio)
    setCurrentMs(el.currentTime * 1000)
  }

  function cycleSpeed(e) {
    e.stopPropagation()
    setSpeedIdx((i) => (i + 1) % SPEEDS.length)
  }

  const displayTime = playing || currentMs > 0 ? formatDurationMs(currentMs) : formatDurationMs(durationMs)

  return (
    <div className="flex min-w-[218px] max-w-[270px] items-center gap-2.5 py-1 pr-1">
      {src && (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
              setDurationMs(e.currentTarget.duration * 1000)
            }
          }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget
            const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : durationMs / 1000
            setCurrentMs(el.currentTime * 1000)
            setProgress(dur > 0 ? Math.min(1, el.currentTime / dur) : 0)
          }}
          onEnded={() => {
            setPlaying(false)
            setProgress(0)
            setCurrentMs(0)
          }}
        />
      )}

      <button
        type="button"
        onClick={togglePlay}
        disabled={loading || !src}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-sm transition-transform active:scale-90 cursor-pointer disabled:opacity-50"
        style={{
          background: isMe ? 'rgba(255,255,255,0.2)' : 'var(--accent)',
          color: isMe ? 'currentColor' : 'var(--accent-ink)',
        }}
      >
        {loading ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
        ) : playing ? (
          <Pause className="h-4 w-4" fill="currentColor" />
        ) : (
          <Play className="h-4 w-4 ml-0.5" fill="currentColor" />
        )}
      </button>

      <div className="flex flex-1 flex-col gap-1 min-w-0">
        <div className="flex h-6 items-center gap-[2.5px]">
          {WAVE_BARS.map((h, i) => {
            const filled = i / WAVE_BARS.length <= progress
            return (
              <button
                key={i}
                type="button"
                aria-label="Seek voice note"
                onClick={(e) => handleSeek(i, e)}
                className="flex h-full flex-1 items-center cursor-pointer"
              >
                <span
                  className="w-full rounded-full transition-opacity"
                  style={{
                    height: `${h}%`,
                    background: filled ? 'var(--status-read)' : 'currentColor',
                    opacity: filled ? 1 : 0.34,
                  }}
                />
              </button>
            )
          })}
        </div>
        <div className="flex items-center justify-between text-[10px] font-mono opacity-80">
          <span>{displayTime}</span>
          <button
            type="button"
            onClick={cycleSpeed}
            className="rounded-full px-1.5 py-0.25 text-[9px] font-bold hover:bg-black/15 cursor-pointer"
            style={{ background: 'rgba(0,0,0,0.14)' }}
          >
            {SPEEDS[speedIdx]}×
          </button>
        </div>
      </div>
    </div>
  )
}

export function ImageLightbox({ image, onClose }) {
  if (!image) return null
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
    >
      <div className="absolute right-4 top-4 flex items-center gap-2" style={{ top: 'max(1rem, env(safe-area-inset-top))' }}>
        <a
          href={image.url}
          download={image.title || 'warg-photo.jpg'}
          onClick={(e) => e.stopPropagation()}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          aria-label="Download image"
        >
          <Download className="h-5 w-5" />
        </a>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          aria-label="Close preview"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <img
        src={image.url}
        alt={image.title || 'Photo'}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88dvh] max-w-[94vw] rounded-2xl object-contain shadow-2xl"
      />
    </div>
  )
}

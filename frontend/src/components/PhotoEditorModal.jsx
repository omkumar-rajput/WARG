import { useState, useEffect, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  X,
  RotateCw,
  Crop,
  SlidersHorizontal,
  Pen,
  Type,
  Undo2,
  Send,
  Trash2,
} from 'lucide-react'
import { compressCanvasProgressive, formatBytes } from '../lib/mediaUtils'

const FILTERS = [
  { id: 'none', label: 'Original', css: 'none' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(1.38) contrast(1.08)' },
  { id: 'warm', label: 'Warm', css: 'sepia(0.22) saturate(1.22) brightness(1.04)' },
  { id: 'cool', label: 'Cool', css: 'hue-rotate(12deg) saturate(1.08) contrast(1.05)' },
  { id: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.22) brightness(1.04)' },
  { id: 'fade', label: 'Fade', css: 'contrast(0.88) brightness(1.08) saturate(0.82)' },
  { id: 'gold', label: 'Gold', css: 'sepia(0.32) contrast(1.08) brightness(1.03) saturate(1.18)' },
]

const CROPS = [
  { id: 'orig', label: 'Original', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
]

const PEN_COLORS = ['#c9a96e', '#ffffff', '#00a884', '#ef4444', '#38bdf8', '#facc15']

function drawComposite(canvas, img, { rotation, cropId, filterCss, strokes, overlayText, overlayColor }) {
  if (!canvas || !img) return
  const rotRad = (rotation * Math.PI) / 180
  const swapped = rotation % 180 !== 0
  const rotW = swapped ? img.naturalHeight : img.naturalWidth
  const rotH = swapped ? img.naturalWidth : img.naturalHeight

  const crop = CROPS.find((c) => c.id === cropId) || CROPS[0]
  let srcW = rotW
  let srcH = rotH
  if (crop.ratio) {
    const curRatio = rotW / rotH
    if (curRatio > crop.ratio) {
      srcW = Math.round(rotH * crop.ratio)
    } else {
      srcH = Math.round(rotW / crop.ratio)
    }
  }

  // Cap export resolution cleanly so uploads stay crisp and lightweight
  const maxDim = 1440
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH))
  const outW = Math.max(1, Math.round(srcW * scale))
  const outH = Math.max(1, Math.round(srcH * scale))

  canvas.width = outW
  canvas.height = outH
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, outW, outH)

  ctx.save()
  ctx.filter = filterCss || 'none'
  ctx.translate(outW / 2, outH / 2)
  ctx.rotate(rotRad)
  const drawW = img.naturalWidth * scale
  const drawH = img.naturalHeight * scale
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH)
  ctx.restore()

  // Freehand markup strokes (normalized 0..1 coordinates)
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const stroke of strokes) {
    if (stroke.points.length < 2) continue
    ctx.strokeStyle = stroke.color
    ctx.lineWidth = Math.max(3, Math.round(Math.min(outW, outH) * 0.0085))
    ctx.beginPath()
    stroke.points.forEach((p, idx) => {
      const x = p.x * outW
      const y = p.y * outH
      if (idx === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
  }
  ctx.restore()

  // Optional overlay text
  if (overlayText && overlayText.trim()) {
    ctx.save()
    const fontSize = Math.max(20, Math.round(outW * 0.055))
    ctx.font = `700 ${fontSize}px 'Plus Jakarta Sans', sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const lines = overlayText.trim().split('\n')
    const lineH = fontSize * 1.24
    const startY = outH * 0.8 - ((lines.length - 1) * lineH) / 2
    ctx.shadowColor = 'rgba(0,0,0,0.75)'
    ctx.shadowBlur = 10
    ctx.fillStyle = overlayColor || '#ffffff'
    lines.forEach((line, i) => {
      ctx.fillText(line, outW / 2, startY + i * lineH, outW * 0.88)
    })
    ctx.restore()
  }
}

export default function PhotoEditorModal({ file, onCancel, onSend }) {
  const [imgEl, setImgEl] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [rotation, setRotation] = useState(0)
  const [cropId, setCropId] = useState('orig')
  const [filterId, setFilterId] = useState('none')
  const [activeTool, setActiveTool] = useState(null) // 'filter' | 'crop' | 'draw' | 'text' | null
  const [penColor, setPenColor] = useState(PEN_COLORS[0])
  const [strokes, setStrokes] = useState([])
  const [overlayText, setOverlayText] = useState('')
  const [textColor, setTextColor] = useState('#ffffff')
  const [caption, setCaption] = useState('')
  const [sizeHint, setSizeHint] = useState('')
  const [sending, setSending] = useState(false)

  const canvasRef = useRef(null)
  const drawingRef = useRef(false)
  const activeFilter = FILTERS.find((f) => f.id === filterId) || FILTERS[0]

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    const img = new Image()
    img.onload = () => setImgEl(img)
    img.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  const redraw = useCallback(() => {
    if (!canvasRef.current || !imgEl) return
    drawComposite(canvasRef.current, imgEl, {
      rotation,
      cropId,
      filterCss: activeFilter.css,
      strokes,
      overlayText,
      overlayColor: textColor,
    })
  }, [imgEl, rotation, cropId, activeFilter.css, strokes, overlayText, textColor])

  useEffect(() => {
    redraw()
  }, [redraw])

  // Estimate compressed size whenever edits settle
  useEffect(() => {
    if (!canvasRef.current || !imgEl) return
    const t = setTimeout(async () => {
      try {
        const out = await compressCanvasProgressive(canvasRef.current, file?.name || 'photo.jpg')
        if (out) setSizeHint(formatBytes(out.size))
      } catch {}
    }, 280)
    return () => clearTimeout(t)
  }, [imgEl, rotation, cropId, activeFilter.css, strokes.length, overlayText, file])

  function getPoint(ev) {
    const rect = canvasRef.current.getBoundingClientRect()
    const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX
    const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    }
  }

  function handlePointerDown(ev) {
    if (activeTool !== 'draw') return
    ev.preventDefault()
    drawingRef.current = true
    const pt = getPoint(ev)
    setStrokes((prev) => [...prev, { color: penColor, points: [pt] }])
  }

  function handlePointerMove(ev) {
    if (!drawingRef.current || activeTool !== 'draw') return
    ev.preventDefault()
    const pt = getPoint(ev)
    setStrokes((prev) => {
      if (!prev.length) return prev
      const next = [...prev]
      next[next.length - 1] = {
        ...next[next.length - 1],
        points: [...next[next.length - 1].points, pt],
      }
      return next
    })
  }

  function handlePointerUp() {
    drawingRef.current = false
  }

  async function handleConfirmSend(e) {
    e?.preventDefault()
    if (!canvasRef.current || sending) return
    setSending(true)
    try {
      // Preserve GIF animation if untouched
      const isUntouchedGif =
        file?.type === 'image/gif' &&
        rotation === 0 &&
        cropId === 'orig' &&
        filterId === 'none' &&
        strokes.length === 0 &&
        !overlayText.trim() &&
        file.size <= 4 * 1024 * 1024

      const finalFile = isUntouchedGif
        ? file
        : await compressCanvasProgressive(canvasRef.current, file?.name || 'photo.jpg')
      const localUrl = URL.createObjectURL(finalFile || file)
      onSend?.(finalFile || file, caption.trim() || '📷 Photo', localUrl)
    } finally {
      setSending(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[85] flex flex-col bg-[#08090c] text-[#f3efe6]"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top Toolbar */}
      <header className="flex shrink-0 items-center justify-between gap-2 px-3 sm:px-5 pb-2">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel photo"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {sizeHint && (
          <span className="hidden sm:inline-flex items-center rounded-full border border-[#c9a96e]/30 bg-black/40 px-2.5 py-0.5 font-mono text-[10px] text-[#e6d3ad]">
            Optimized • {sizeHint}
          </span>
        )}

        <div className="flex items-center gap-1.5">
          {[
            { id: 'crop', icon: Crop, label: 'Crop' },
            { id: 'filter', icon: SlidersHorizontal, label: 'Filters' },
            { id: 'draw', icon: Pen, label: 'Draw' },
            { id: 'text', icon: Type, label: 'Text' },
          ].map(({ id, icon: Icon, label }) => {
            const active = activeTool === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTool(active ? null : id)}
                title={label}
                aria-label={label}
                className="flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer"
                style={{
                  background: active ? '#c9a96e' : 'rgba(255,255,255,0.1)',
                  color: active ? '#090a0d' : '#f3efe6',
                }}
              >
                <Icon className="h-4.5 w-4.5" />
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            title="Rotate 90°"
            aria-label="Rotate"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <RotateCw className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* Center Canvas Preview */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-3 sm:px-8 py-2">
        <canvas
          ref={canvasRef}
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onMouseLeave={handlePointerUp}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
          className={`max-h-full max-w-full rounded-xl shadow-2xl ${
            activeTool === 'draw' ? 'cursor-crosshair touch-none' : ''
          }`}
        />
        {!imgEl && (
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-[#c9a96e]" />
        )}
      </div>

      {/* Contextual Tool Strip */}
      {activeTool === 'filter' && (
        <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-4 pb-2.5">
          {FILTERS.map((f) => {
            const active = filterId === f.id
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterId(f.id)}
                className="flex shrink-0 flex-col items-center gap-1 cursor-pointer"
              >
                <div
                  className="h-12 w-12 overflow-hidden rounded-xl border-2 transition-transform"
                  style={{ borderColor: active ? '#c9a96e' : 'rgba(255,255,255,0.18)' }}
                >
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt={f.label}
                      className="h-full w-full object-cover"
                      style={{ filter: f.css }}
                    />
                  )}
                </div>
                <span className={`text-[10px] ${active ? 'font-bold text-[#c9a96e]' : 'text-white/70'}`}>
                  {f.label}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {activeTool === 'crop' && (
        <div className="flex shrink-0 items-center justify-center gap-2 px-4 pb-2.5">
          {CROPS.map((c) => {
            const active = cropId === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCropId(c.id)}
                className="rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  background: active ? '#c9a96e' : 'rgba(255,255,255,0.08)',
                  borderColor: active ? '#c9a96e' : 'rgba(255,255,255,0.18)',
                  color: active ? '#090a0d' : '#f3efe6',
                }}
              >
                {c.label}
              </button>
            )
          })}
        </div>
      )}

      {activeTool === 'draw' && (
        <div className="flex shrink-0 items-center justify-center gap-2.5 px-4 pb-2.5">
          {PEN_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setPenColor(c)}
              className="h-7 w-7 rounded-full border-2 cursor-pointer transition-transform hover:scale-110"
              style={{ background: c, borderColor: penColor === c ? '#fff' : 'transparent' }}
              aria-label={`Pen color ${c}`}
            />
          ))}
          <button
            type="button"
            disabled={!strokes.length}
            onClick={() => setStrokes((s) => s.slice(0, -1))}
            className="ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 disabled:opacity-35 cursor-pointer"
            title="Undo stroke"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!strokes.length}
            onClick={() => setStrokes([])}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-rose-400 disabled:opacity-35 cursor-pointer"
            title="Clear drawing"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}

      {activeTool === 'text' && (
        <div className="mx-auto flex w-full max-w-md shrink-0 items-center gap-2 px-4 pb-2.5">
          <input
            autoFocus
            value={overlayText}
            onChange={(e) => setOverlayText(e.target.value)}
            placeholder="Text stamped on photo..."
            className="flex-1 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-white placeholder-white/45 outline-none focus:border-[#c9a96e]"
          />
          <div className="flex gap-1.5">
            {['#ffffff', '#c9a96e', '#00a884', '#ef4444'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setTextColor(c)}
                className="h-6 w-6 rounded-full border-2 cursor-pointer"
                style={{ background: c, borderColor: textColor === c ? '#fff' : 'transparent' }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Bottom Caption + Send Bar */}
      <form
        onSubmit={handleConfirmSend}
        className="mx-auto flex w-full max-w-2xl shrink-0 items-center gap-2.5 px-3 sm:px-5 pt-1"
      >
        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Add a caption..."
          className="flex-1 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-[16px] sm:text-sm text-white placeholder-white/50 outline-none focus:border-[#c9a96e]"
        />
        <motion.button
          type="submit"
          disabled={sending || !imgEl}
          whileTap={{ scale: 0.92 }}
          aria-label="Send photo"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-xl cursor-pointer disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #d7bc83 0%, #b89352 100%)', color: '#090a0d' }}
        >
          {sending ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#090a0d]/30 border-t-[#090a0d]" />
          ) : (
            <Send className="h-5 w-5" />
          )}
        </motion.button>
      </form>
    </motion.div>
  )
}

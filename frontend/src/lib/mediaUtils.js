import { api } from './api'

const objectUrlCache = new Map()
const inFlightCache = new Map()

export function primeMediaCache(mediaUrl, objectUrl) {
  if (mediaUrl && objectUrl) {
    objectUrlCache.set(mediaUrl, objectUrl)
  }
}

export async function fetchMediaObjectUrl(mediaUrl) {
  if (!mediaUrl) return null
  if (objectUrlCache.has(mediaUrl)) return objectUrlCache.get(mediaUrl)
  if (inFlightCache.has(mediaUrl)) return inFlightCache.get(mediaUrl)

  const promise = api
    .fetchMediaBlob(mediaUrl)
    .then((blob) => {
      const url = URL.createObjectURL(blob)
      objectUrlCache.set(mediaUrl, url)
      return url
    })
    .finally(() => {
      inFlightCache.delete(mediaUrl)
    })

  inFlightCache.set(mediaUrl, promise)
  return promise
}

export function formatDurationMs(ms) {
  if (!ms || !Number.isFinite(ms) || ms < 0) return '0:00'
  const totalSec = Math.round(ms / 1000)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function canvasToJpegFile(canvas, filename, quality) {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          resolve(null)
          return
        }
        resolve(
          new File([blob], filename.replace(/\.[^.]+$/, '') + '.jpg', {
            type: 'image/jpeg',
          }),
        )
      },
      'image/jpeg',
      quality,
    )
  })
}

/**
 * Smart progressive image compressor: shrinks huge phone camera shots down to <= targetBytes
 * while preserving crisp visual fidelity. Animated GIFs pass through untouched under 4 MB.
 */
export async function compressImage(file, maxDim = 1440, quality = 0.82, targetBytes = 900 * 1024) {
  if (file.type === 'image/gif' && file.size <= 4 * 1024 * 1024) {
    return file
  }
  return new Promise((resolve) => {
    const img = new Image()
    const tempUrl = URL.createObjectURL(file)
    img.onload = async () => {
      URL.revokeObjectURL(tempUrl)
      const passes = [
        { dim: maxDim, q: quality },
        { dim: 1280, q: 0.74 },
        { dim: 1024, q: 0.66 },
        { dim: 800, q: 0.56 },
      ]
      let best = file
      for (const pass of passes) {
        let { width, height } = img
        if (width > pass.dim || height > pass.dim) {
          if (width >= height) {
            height = Math.round((height * pass.dim) / width)
            width = pass.dim
          } else {
            width = Math.round((width * pass.dim) / height)
            height = pass.dim
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        const out = await canvasToJpegFile(canvas, file.name || 'photo.jpg', pass.q)
        if (out) {
          best = out
          if (out.size <= targetBytes) break
        }
      }
      resolve(best)
    }
    img.onerror = () => {
      URL.revokeObjectURL(tempUrl)
      resolve(file)
    }
    img.src = tempUrl
  })
}

export async function compressCanvasProgressive(canvas, filename = 'photo.jpg', targetBytes = 900 * 1024) {
  for (const q of [0.85, 0.76, 0.66, 0.56]) {
    const f = await canvasToJpegFile(canvas, filename, q)
    if (f && (f.size <= targetBytes || q === 0.56)) return f
  }
  return canvasToJpegFile(canvas, filename, 0.75)
}

export function pickSupportedAudioMime() {
  if (typeof MediaRecorder === 'undefined') return ''
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ]
  return candidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || ''
}

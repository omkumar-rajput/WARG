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

/**
 * Compresses large camera photos client-side to keep uploads lightning fast and DB storage lean.
 * Preserves animated GIFs untouched.
 */
export async function compressImage(file, maxDim = 1280, quality = 0.8) {
  if (file.type === 'image/gif' || file.size < 180 * 1024) {
    return file
  }
  return new Promise((resolve) => {
    const img = new Image()
    const tempUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(tempUrl)
      let { width, height } = img
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width)
          width = maxDim
        } else {
          width = Math.round((width * maxDim) / height)
          height = maxDim
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file)
            return
          }
          resolve(
            new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
              type: 'image/jpeg',
            }),
          )
        },
        'image/jpeg',
        quality,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(tempUrl)
      resolve(file)
    }
    img.src = tempUrl
  })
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

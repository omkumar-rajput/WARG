/**
 * WARG Luxury Sound Engine (Web Audio API synthesis — zero external MP3 assets, 0ms latency).
 * Inspired by WhatsApp's tactile audio design with a warmer, calmer luxury tone.
 */

let sharedCtx = null

function getCtx() {
  if (typeof window === 'undefined') return null
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return null
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new AudioCtx()
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {})
  }
  return sharedCtx
}

export function unlockAudio() {
  try {
    getCtx()
  } catch {
    // Ignore autoplay errors
  }
}

function playTone(ctx, { freq, endFreq = null, start = 0, duration = 0.12, gain = 0.08, type = 'sine' }) {
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  const t0 = ctx.currentTime + start
  osc.frequency.setValueAtTime(freq, t0)
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration)
  }
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.015, duration * 0.2))
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  osc.connect(g)
  g.connect(ctx.destination)
  osc.start(t0)
  osc.stop(t0 + duration + 0.02)
}

/** Crisp, subtle outgoing message pop (WhatsApp-style) */
export function playSend() {
  const ctx = getCtx()
  if (!ctx) return
  try {
    playTone(ctx, { freq: 440, endFreq: 860, start: 0, duration: 0.055, gain: 0.055, type: 'sine' })
    playTone(ctx, { freq: 920, endFreq: 680, start: 0.015, duration: 0.04, gain: 0.02, type: 'triangle' })
  } catch {}
}

/** Incoming message tone: ultra-soft wooden tap if chat is open, warm dual-chime otherwise */
export function playReceive(isActiveChat = false) {
  const ctx = getCtx()
  if (!ctx) return
  try {
    if (isActiveChat) {
      playTone(ctx, { freq: 520, endFreq: 390, start: 0, duration: 0.075, gain: 0.045, type: 'sine' })
    } else {
      playTone(ctx, { freq: 587.33, start: 0, duration: 0.16, gain: 0.075, type: 'sine' }) // D5
      playTone(ctx, { freq: 880, start: 0.075, duration: 0.26, gain: 0.07, type: 'sine' }) // A5
      playTone(ctx, { freq: 1174.66, start: 0.075, duration: 0.22, gain: 0.022, type: 'triangle' }) // D6 shimmer
    }
  } catch {}
}

/** WhatsApp-inspired ascending double-bip when starting voice note recording */
export function playVoiceStart() {
  const ctx = getCtx()
  if (!ctx) return
  try {
    playTone(ctx, { freq: 520, start: 0, duration: 0.065, gain: 0.06, type: 'sine' })
    playTone(ctx, { freq: 780, start: 0.07, duration: 0.085, gain: 0.07, type: 'sine' })
  } catch {}
}

/** Soft descending chirp when stopping or discarding a voice note */
export function playVoiceStop() {
  const ctx = getCtx()
  if (!ctx) return
  try {
    playTone(ctx, { freq: 720, start: 0, duration: 0.06, gain: 0.055, type: 'sine' })
    playTone(ctx, { freq: 480, start: 0.065, duration: 0.09, gain: 0.055, type: 'sine' })
  } catch {}
}

/** Outgoing call ringback (classic warm dual-sine every 3.5s while callee is online) */
export function startRingback() {
  let stopped = false
  let timer = null

  const ring = () => {
    if (stopped) return
    const ctx = getCtx()
    if (ctx) {
      try {
        playTone(ctx, { freq: 440, start: 0, duration: 1.25, gain: 0.045, type: 'sine' })
        playTone(ctx, { freq: 480, start: 0, duration: 1.25, gain: 0.045, type: 'sine' })
      } catch {}
    }
    timer = setTimeout(ring, 3500)
  }

  ring()
  return () => {
    stopped = true
    clearTimeout(timer)
  }
}

/** Luxury incoming call ringtone (warm marimba/harp D-major arpeggio loop) */
export function startRingtone() {
  let stopped = false
  let timer = null

  const chime = () => {
    if (stopped) return
    const ctx = getCtx()
    if (ctx) {
      try {
        const notes = [587.33, 739.99, 880, 1174.66] // D5 F#5 A5 D6
        notes.forEach((f, idx) => {
          playTone(ctx, { freq: f, start: idx * 0.11, duration: 0.55, gain: 0.07, type: 'sine' })
          playTone(ctx, { freq: f * 2, start: idx * 0.11, duration: 0.25, gain: 0.015, type: 'triangle' })
        })
        // Gentle echo phrase
        playTone(ctx, { freq: 880, start: 0.62, duration: 0.5, gain: 0.055, type: 'sine' })
        playTone(ctx, { freq: 1174.66, start: 0.74, duration: 0.65, gain: 0.06, type: 'sine' })
      } catch {}
    }
    timer = setTimeout(chime, 2600)
  }

  chime()
  return () => {
    stopped = true
    clearTimeout(timer)
  }
}

/** Soft low double-beep when calling an offline user (no ring) */
export function playCallOffline() {
  const ctx = getCtx()
  if (!ctx) return
  try {
    playTone(ctx, { freq: 340, start: 0, duration: 0.11, gain: 0.06, type: 'sine' })
    playTone(ctx, { freq: 300, start: 0.18, duration: 0.14, gain: 0.06, type: 'sine' })
  } catch {}
}

/** Crisp uplifting connected chime */
export function playCallConnected() {
  const ctx = getCtx()
  if (!ctx) return
  try {
    playTone(ctx, { freq: 523.25, start: 0, duration: 0.18, gain: 0.06, type: 'sine' }) // C5
    playTone(ctx, { freq: 783.99, start: 0.08, duration: 0.24, gain: 0.06, type: 'sine' }) // G5
  } catch {}
}

/** Clean descending call hang-up tone */
export function playCallEnd() {
  const ctx = getCtx()
  if (!ctx) return
  try {
    playTone(ctx, { freq: 440, endFreq: 210, start: 0, duration: 0.2, gain: 0.06, type: 'sine' })
  } catch {}
}

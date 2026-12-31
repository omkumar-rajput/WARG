import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  RefreshCw,
  WifiOff,
  Lock,
  Check,
} from 'lucide-react'

function formatCallTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function CallOverlay({
  call,
  localStream,
  remoteStream,
  micMuted,
  camOff,
  onAccept,
  onDecline,
  onHangup,
  onToggleMic,
  onToggleCam,
  onSwitchCamera,
  onRequestCallPermission,
}) {
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const remoteAudioRef = useRef(null)
  const [elapsed, setElapsed] = useState(0)

  const isVideo = call?.callType === 'VIDEO'
  const isConnected = call?.status === 'connected'

  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream || null
    }
  }, [localStream, isVideo, call?.status])

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream || null
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = remoteStream || null
    }
  }, [remoteStream, isVideo, call?.status])

  useEffect(() => {
    if (!isConnected) {
      setElapsed(0)
      return
    }
    const startedAt = call?.connectedAt || Date.now()
    const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)))
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [isConnected, call?.connectedAt])

  if (!call) return null

  const peerName = call.peerName || 'Unknown'
  const peerInitials = peerName
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const statusLabel = {
    incoming: isVideo ? 'Incoming video call...' : 'Incoming voice call...',
    outgoing: 'Ringing...',
    connecting: 'Connecting...',
    connected: formatCallTime(elapsed),
    offline: 'Offline • Unable to ring',
    permission_denied: call.reason || 'Approval required to call',
    permission_sent: 'Call request sent',
    busy: 'Busy on another call',
    declined: 'Call declined',
    missed: 'No answer',
    ended: 'Call ended',
  }[call.status] || ''

  const showTerminal = ['offline', 'permission_denied', 'permission_sent', 'busy', 'declined', 'missed', 'ended'].includes(call.status)

  return (
    <AnimatePresence>
      <motion.div
        key="warg-call-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 z-[90] flex flex-col items-center justify-between overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 90% 60% at 50% 18%, rgba(201,169,110,0.16) 0%, transparent 60%), radial-gradient(ellipse 80% 70% at 50% 100%, rgba(0,168,132,0.12) 0%, transparent 65%), #090a0e',
          color: '#f3efe6',
          paddingTop: 'max(1.75rem, env(safe-area-inset-top))',
          paddingBottom: 'max(2rem, env(safe-area-inset-bottom))',
        }}
      >
        {/* Always keep an audio element attached for audio calls (and reliable mobile playback) */}
        <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

        {/* Full-bleed remote video when connected */}
        {isVideo && isConnected && (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        {/* Top gradient scrim for video legibility */}
        {isVideo && isConnected && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/75 to-transparent" />
        )}

        {/* Top Call Header */}
        <div className="relative z-10 flex flex-col items-center gap-1 px-6 text-center">
          <div className="flex items-center gap-1.5 rounded-full border border-[#c9a96e]/30 bg-black/30 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e6d3ad] backdrop-blur-md">
            {isVideo ? <Video className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
            <span>WARG Encrypted {isVideo ? 'Video' : 'Voice'}</span>
          </div>
          {isVideo && isConnected && (
            <>
              <h2 className="mt-2 text-2xl font-bold tracking-wide text-white drop-shadow">{peerName}</h2>
              <p className="font-mono text-xs tracking-widest text-white/80">{statusLabel}</p>
            </>
          )}
        </div>

        {/* Center Avatar / Pulsing Rings (Audio call, ringing, or terminal status) */}
        {!(isVideo && isConnected) && (
          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            <div className="relative flex h-44 w-44 items-center justify-center">
              {(call.status === 'outgoing' || call.status === 'incoming') && (
                <>
                  <motion.span
                    animate={{ scale: [1, 1.48], opacity: [0.45, 0] }}
                    transition={{ repeat: Infinity, duration: 2, ease: 'easeOut' }}
                    className="absolute h-32 w-32 rounded-full border border-[#c9a96e]/60"
                  />
                  <motion.span
                    animate={{ scale: [1, 1.72], opacity: [0.3, 0] }}
                    transition={{ repeat: Infinity, duration: 2, delay: 0.65, ease: 'easeOut' }}
                    className="absolute h-32 w-32 rounded-full border border-[#c9a96e]/40"
                  />
                </>
              )}
              {isConnected && !isVideo && (
                <motion.span
                  animate={{ scale: [1, 1.25, 1], opacity: [0.35, 0.15, 0.35] }}
                  transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                  className="absolute h-36 w-36 rounded-full bg-[#00a884]/25"
                />
              )}
              <div
                className="relative flex h-28 w-28 items-center justify-center rounded-full border text-3xl font-bold shadow-2xl"
                style={{
                  borderColor:
                    call.status === 'offline'
                      ? 'rgba(244,63,94,0.5)'
                      : call.status === 'permission_denied' || call.status === 'permission_sent'
                        ? 'rgba(201,169,110,0.6)'
                        : 'rgba(201,169,110,0.55)',
                  background:
                    call.status === 'offline'
                      ? 'rgba(244,63,94,0.12)'
                      : 'linear-gradient(145deg, rgba(201,169,110,0.22), rgba(20,23,31,0.95))',
                  color: call.status === 'offline' ? '#fda4af' : '#f3efe6',
                }}
              >
                {call.status === 'offline' ? (
                  <WifiOff className="h-10 w-10" />
                ) : call.status === 'permission_denied' ? (
                  <Lock className="h-10 w-10 text-[#c9a96e]" />
                ) : call.status === 'permission_sent' ? (
                  <Check className="h-10 w-10 text-[#00a884]" />
                ) : (
                  peerInitials
                )}
              </div>
            </div>

            <h2 className="mt-4 text-3xl font-semibold tracking-wide text-[#f3efe6]">{peerName}</h2>
            <p
              className={`mt-1.5 text-sm tracking-wide ${
                isConnected ? 'font-mono text-[#53bdeb]' : call.status === 'offline' ? 'text-rose-300' : 'text-[#c9a96e]'
              }`}
            >
              {statusLabel}
            </p>
          </div>
        )}

        {/* Picture-in-Picture Local Video preview (mirrored) */}
        {isVideo && localStream && !showTerminal && (
          <div
            className="absolute right-4 z-20 h-40 w-28 sm:h-48 sm:w-36 overflow-hidden rounded-2xl border border-white/20 bg-black/60 shadow-2xl"
            style={{ bottom: 'calc(112px + env(safe-area-inset-bottom))' }}
          >
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className={`h-full w-full object-cover -scale-x-100 ${camOff ? 'opacity-0' : 'opacity-100'}`}
            />
            {camOff && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#14171f] text-white/70">
                <VideoOff className="h-6 w-6" />
              </div>
            )}
          </div>
        )}

        {/* Bottom Floating Control Dock */}
        <div className="relative z-20 flex items-center justify-center gap-4 sm:gap-5 px-6">
          {call.status === 'incoming' ? (
            <>
              <button
                type="button"
                onClick={onDecline}
                aria-label="Decline call"
                className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-white shadow-xl transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                <PhoneOff className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={onAccept}
                aria-label="Accept call"
                className="flex h-16 w-16 items-center justify-center rounded-full bg-[#00a884] text-white shadow-xl transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                {isVideo ? <Video className="h-6 w-6" /> : <Phone className="h-6 w-6" />}
              </button>
            </>
          ) : showTerminal ? (
            <div className="flex flex-wrap items-center justify-center gap-3">
              {call.status === 'permission_denied' && call.canRequest && (
                <button
                  type="button"
                  onClick={() => onRequestCallPermission?.(call.peerUserId)}
                  className="rounded-full bg-[#c9a96e] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[#090a0d] shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                >
                  Request Permission
                </button>
              )}
              <button
                type="button"
                onClick={onHangup}
                className="rounded-full border border-white/20 bg-white/10 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md hover:bg-white/20 cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3.5 sm:gap-4 rounded-full border border-white/15 bg-black/50 px-5 py-3 shadow-2xl backdrop-blur-xl">
              <button
                type="button"
                onClick={onToggleMic}
                aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors cursor-pointer ${
                  micMuted ? 'bg-white text-[#090a0d]' : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {micMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              {isVideo && (
                <>
                  <button
                    type="button"
                    onClick={onToggleCam}
                    aria-label={camOff ? 'Turn camera on' : 'Turn camera off'}
                    className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors cursor-pointer ${
                      camOff ? 'bg-white text-[#090a0d]' : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    {camOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                  </button>
                  <button
                    type="button"
                    onClick={onSwitchCamera}
                    aria-label="Switch camera"
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-4.5 w-4.5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onHangup}
                aria-label="End call"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                <PhoneOff className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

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
  Sparkles,
  Maximize2,
  Minimize2,
  FlipHorizontal,
  Expand,
  Shrink,
  GripHorizontal,
} from 'lucide-react'

const VIDEO_FILTERS = [
  { id: 'none', label: 'Natural', css: 'none' },
  { id: 'warm', label: 'Warm', css: 'sepia(0.18) saturate(1.22) brightness(1.04)' },
  { id: 'cool', label: 'Cinema', css: 'hue-rotate(12deg) contrast(1.08) saturate(1.08)' },
  { id: 'studio', label: 'Studio', css: 'brightness(1.09) contrast(1.1) saturate(1.12)' },
  { id: 'glow', label: 'Soft Glow', css: 'brightness(1.08) contrast(0.95) saturate(1.14)' },
  { id: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.24) brightness(1.05)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(0.35) contrast(0.94) brightness(1.04)' },
]

function formatCallTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function CallOverlay({
  call,
  localStream,
  remoteStream,
  remoteFilter = 'none',
  micMuted,
  camOff,
  onAccept,
  onDecline,
  onHangup,
  onToggleMic,
  onToggleCam,
  onSwitchCamera,
  onRequestCallPermission,
  onChangeFilter,
}) {
  const containerRef = useRef(null)
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const remoteAudioRef = useRef(null)
  const [elapsed, setElapsed] = useState(0)
  const [fitMode, setFitMode] = useState('contain') // 'contain' preserves full natural camera ratio!
  const [mirrorLocal, setMirrorLocal] = useState(true)
  const [localFilterId, setLocalFilterId] = useState('none')
  const [filterBarOpen, setFilterBarOpen] = useState(false)
  const [pipLarge, setPipLarge] = useState(false)
  const [pipAspect, setPipAspect] = useState(16 / 9)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const isVideo = call?.callType === 'VIDEO'
  const isConnected = call?.status === 'connected'

  const localFilterCss = (VIDEO_FILTERS.find((f) => f.id === localFilterId) || VIDEO_FILTERS[0]).css
  const remoteFilterCss = (VIDEO_FILTERS.find((f) => f.id === remoteFilter) || VIDEO_FILTERS[0]).css

  useEffect(() => {
    if (!call) {
      setFilterBarOpen(false)
      setLocalFilterId('none')
      setPipLarge(false)
    }
  }, [call])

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

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  function handleSelectFilter(id) {
    setLocalFilterId(id)
    onChangeFilter?.(id)
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.().catch(() => {})
    }
  }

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

  const showTerminal = [
    'offline',
    'permission_denied',
    'permission_sent',
    'busy',
    'declined',
    'missed',
    'ended',
  ].includes(call.status)

  // Compute exact adaptive PiP dimensions from real captured sensor ratio (laptop 16:9, phone portrait)
  const isLandscapePip = pipAspect >= 1
  const pipWidth = pipLarge
    ? isLandscapePip
      ? 'clamp(220px, 32vw, 340px)'
      : 'clamp(140px, 32vw, 190px)'
    : isLandscapePip
      ? 'clamp(156px, 22vw, 240px)'
      : 'clamp(100px, 22vw, 132px)'

  return (
    <AnimatePresence>
      <motion.div
        ref={containerRef}
        key="warg-call-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 z-[90] flex flex-col items-center justify-between overflow-hidden select-none"
        style={{
          background:
            'radial-gradient(ellipse 90% 60% at 50% 18%, rgba(201,169,110,0.14) 0%, transparent 60%), radial-gradient(ellipse 80% 70% at 50% 100%, rgba(0,168,132,0.1) 0%, transparent 65%), #07080b',
          color: '#f3efe6',
          paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        }}
      >
        <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

        {/* Full-bleed remote video preserving native camera aspect ratio by default */}
        {isVideo && isConnected && (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className={`absolute inset-0 h-full w-full transition-all duration-300 ${
              fitMode === 'cover' ? 'object-cover' : 'object-contain'
            }`}
            style={{ filter: remoteFilterCss }}
          />
        )}

        {isVideo && isConnected && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 to-transparent" />
        )}

        {/* Top Bar */}
        <div className="relative z-10 flex w-full max-w-5xl items-start justify-between px-4 sm:px-6">
          <div className="flex flex-col items-start gap-1">
            <div className="flex items-center gap-1.5 rounded-full border border-[#c9a96e]/30 bg-black/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e6d3ad] backdrop-blur-md">
              {isVideo ? <Video className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
              <span>{isVideo ? 'HD Encrypted Video' : 'Encrypted Voice'}</span>
            </div>
            {isVideo && isConnected && (
              <div className="mt-1 pl-1">
                <h2 className="text-xl sm:text-2xl font-bold tracking-wide text-white drop-shadow">{peerName}</h2>
                <p className="font-mono text-xs tracking-widest text-white/80">{statusLabel}</p>
              </div>
            )}
          </div>

          {isVideo && isConnected && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFitMode((m) => (m === 'contain' ? 'cover' : 'contain'))}
                title={fitMode === 'contain' ? 'Fill screen (crop edges)' : 'Fit full camera frame'}
                className="flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 text-[11px] font-semibold text-white/90 backdrop-blur-md hover:bg-black/70 cursor-pointer"
              >
                {fitMode === 'contain' ? <Expand className="h-3.5 w-3.5" /> : <Shrink className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{fitMode === 'contain' ? 'Fit' : 'Fill'}</span>
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/90 backdrop-blur-md hover:bg-black/70 cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>
          )}
        </div>

        {/* Center Avatar / Pulsing Rings */}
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
                    call.status === 'offline' ? 'rgba(244,63,94,0.5)' : 'rgba(201,169,110,0.55)',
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

        {/* Draggable, Aspect-Ratio-Adaptive Local Video Preview (PiP) */}
        {isVideo && localStream && !showTerminal && (
          <motion.div
            drag
            dragConstraints={containerRef}
            dragElastic={0.08}
            dragMomentum={false}
            whileDrag={{ scale: 1.03 }}
            onDoubleClick={() => setPipLarge((l) => !l)}
            title="Drag anywhere • Double-click to resize"
            className="group absolute right-4 z-30 cursor-grab active:cursor-grabbing overflow-hidden rounded-2xl border border-white/25 bg-black/70 shadow-2xl touch-none"
            style={{
              width: pipWidth,
              aspectRatio: String(pipAspect),
              bottom: 'calc(108px + env(safe-area-inset-bottom))',
            }}
          >
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              onLoadedMetadata={(e) => {
                const { videoWidth, videoHeight } = e.currentTarget
                if (videoWidth > 0 && videoHeight > 0) {
                  setPipAspect(videoWidth / videoHeight)
                }
              }}
              className={`h-full w-full object-cover transition-all duration-200 ${
                mirrorLocal ? '-scale-x-100' : ''
              } ${camOff ? 'opacity-0' : 'opacity-100'}`}
              style={{ filter: localFilterCss }}
            />
            {camOff && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#14171f] text-white/70">
                <VideoOff className="h-6 w-6" />
              </div>
            )}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center bg-gradient-to-b from-black/55 to-transparent py-1 opacity-0 transition-opacity group-hover:opacity-100">
              <GripHorizontal className="h-4 w-4 text-white/80" />
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setPipLarge((l) => !l)
              }}
              aria-label={pipLarge ? 'Shrink preview' : 'Enlarge preview'}
              className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white/85 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              {pipLarge ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            </button>
          </motion.div>
        )}

        {/* Bottom Dock + Live Video Filters Bar */}
        <div className="relative z-20 flex flex-col items-center gap-3 px-4">
          <AnimatePresence>
            {isVideo && filterBarOpen && !showTerminal && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                className="flex max-w-[calc(100vw-24px)] items-center gap-1.5 overflow-x-auto rounded-full border border-white/15 bg-black/65 px-2.5 py-2 shadow-2xl backdrop-blur-2xl"
              >
                {VIDEO_FILTERS.map((f) => {
                  const active = localFilterId === f.id
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleSelectFilter(f.id)}
                      className="shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
                      style={{
                        background: active ? '#c9a96e' : 'rgba(255,255,255,0.08)',
                        color: active ? '#090a0d' : '#f3efe6',
                      }}
                    >
                      {f.label}
                    </button>
                  )
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {call.status === 'incoming' ? (
            <div className="flex items-center gap-6">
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
            </div>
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
            <div className="flex items-center gap-2 sm:gap-3 rounded-full border border-white/15 bg-black/55 px-3.5 sm:px-5 py-2.5 sm:py-3 shadow-2xl backdrop-blur-2xl">
              <button
                type="button"
                onClick={onToggleMic}
                aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full transition-colors cursor-pointer ${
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
                    className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full transition-colors cursor-pointer ${
                      camOff ? 'bg-white text-[#090a0d]' : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    {camOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterBarOpen((o) => !o)}
                    aria-label="Video filters"
                    title="Video filters"
                    className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full transition-colors cursor-pointer ${
                      filterBarOpen || localFilterId !== 'none'
                        ? 'bg-[#c9a96e] text-[#090a0d]'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    <Sparkles className="h-4.5 w-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMirrorLocal((m) => !m)}
                    aria-label="Mirror video"
                    title={mirrorLocal ? 'Unmirror preview' : 'Mirror preview'}
                    className={`hidden sm:flex h-12 w-12 items-center justify-center rounded-full transition-colors cursor-pointer ${
                      !mirrorLocal ? 'bg-white text-[#090a0d]' : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    <FlipHorizontal className="h-4.5 w-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onSwitchCamera}
                    aria-label="Switch camera"
                    title="Switch camera"
                    className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-4.5 w-4.5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onHangup}
                aria-label="End call"
                className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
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

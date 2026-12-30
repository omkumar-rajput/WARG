import { motion } from 'framer-motion'

/**
 * Minimal, designer-grade 3-state message status indicator.
 * Three curated styles selectable in Settings -> Appearance:
 * - 'iris' (default): Morphing geometric eye — closed lid (sent) -> half-open waking (delivered) -> open luminous iris with natural blink (read)
 * - 'lunar': Moon phase progression — slim crescent (sent) -> half moon (delivered) -> full orb with soft halo (read)
 * - 'pulse': Signal orb — breathing dot (sent) -> twin synced dots (delivered) -> resonant sonar ring (read)
 *
 * Colors use native CSS transitions so CSS variables (--status-read) resolve cleanly in Safari & Chrome.
 */
export const READ_STYLES = [
  { id: 'iris', name: 'Living Iris', desc: 'Closed → waking → open eye' },
  { id: 'lunar', name: 'Lunar Phase', desc: 'Crescent → half → full orb' },
  { id: 'pulse', name: 'Signal Orb', desc: 'Dot → twin sync → ping ring' },
]

function IrisGlyph({ status, size }) {
  const isSent = status === 'sent'
  const isDelivered = status === 'delivered'
  const isRead = status === 'read'

  const w = Math.round(size * 1.25)
  const h = Math.round(size * 0.9)

  // Identical quadratic Bezier command counts keep morphing silky-smooth across browsers
  const upperPath = isSent
    ? 'M 1.8 8.2 Q 11 12.2 20.2 8.2'
    : isDelivered
      ? 'M 1.8 8 Q 11 4.4 20.2 8'
      : 'M 1.5 8 Q 11 1.4 20.5 8'

  const lowerPath = isSent
    ? 'M 1.8 8.2 Q 11 12.2 20.2 8.2'
    : isDelivered
      ? 'M 1.8 8 Q 11 11.6 20.2 8'
      : 'M 1.5 8 Q 11 14.6 20.5 8'

  const washPath = isSent
    ? 'M 1.8 8.2 Q 11 12.2 20.2 8.2 Q 11 12.2 1.8 8.2'
    : isDelivered
      ? 'M 1.8 8 Q 11 4.4 20.2 8 Q 11 11.6 1.8 8'
      : 'M 1.5 8 Q 11 1.4 20.5 8 Q 11 14.6 1.5 8'

  const lidColor = isRead ? 'var(--status-read)' : 'currentColor'

  return (
    <motion.svg
      viewBox="0 0 22 16"
      width={w}
      height={h}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      animate={isSent ? { opacity: [0.42, 0.72, 0.42] } : { opacity: 1 }}
      transition={isSent ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.35 }}
    >
      <motion.g
        animate={isRead ? { scaleY: [1, 1, 0.14, 1, 1] } : { scaleY: 1 }}
        transition={
          isRead
            ? { duration: 4.8, times: [0, 0.9, 0.94, 0.98, 1], repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.3 }
        }
        style={{ transformOrigin: '11px 8px' }}
      >
        {/* Subtle translucent iris wash when open */}
        <motion.path
          initial={false}
          animate={{ d: washPath, fillOpacity: isRead ? 0.14 : isDelivered ? 0.05 : 0 }}
          transition={{
            d: { type: 'spring', stiffness: 260, damping: 24 },
            fillOpacity: { duration: 0.4, ease: 'easeOut' },
          }}
          style={{ fill: 'var(--status-read)' }}
        />

        {/* Upper eyelid */}
        <motion.path
          initial={false}
          animate={{ d: upperPath }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          strokeWidth={isRead ? 1.55 : 1.4}
          strokeLinecap="round"
          style={{ stroke: lidColor, transition: 'stroke 0.35s ease' }}
        />

        {/* Lower eyelid */}
        <motion.path
          initial={false}
          animate={{ d: lowerPath, opacity: isSent ? 0 : 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          strokeWidth={isRead ? 1.45 : 1.25}
          strokeLinecap="round"
          style={{ stroke: lidColor, transition: 'stroke 0.35s ease' }}
        />

        {/* Iris / pupil */}
        <motion.circle
          cy={8}
          initial={false}
          animate={
            isSent
              ? { cx: 11, r: 0, opacity: 0 }
              : isDelivered
                ? { cx: [9.4, 12.6, 11], r: 1.75, opacity: 0.85 }
                : { cx: 11, r: 2.9, opacity: 1 }
          }
          transition={
            isDelivered
              ? { cx: { duration: 2.2, repeat: Infinity, repeatDelay: 1.4, ease: 'easeInOut' }, r: { duration: 0.35 } }
              : { type: 'spring', stiffness: 320, damping: 22 }
          }
          style={{ fill: isRead ? 'var(--status-read)' : 'currentColor', transition: 'fill 0.35s ease' }}
        />

        {/* Crisp specular glint inside the read iris */}
        <motion.circle
          cx={12.05}
          cy={6.95}
          initial={false}
          animate={isRead ? { r: 0.95, opacity: 0.95 } : { r: 0, opacity: 0 }}
          transition={{ duration: 0.3, delay: isRead ? 0.12 : 0 }}
          fill="#ffffff"
        />
      </motion.g>
    </motion.svg>
  )
}

function LunarGlyph({ status, size }) {
  const isSent = status === 'sent'
  const isDelivered = status === 'delivered'
  const isRead = status === 'read'

  return (
    <motion.svg
      viewBox="0 0 18 18"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      animate={isSent ? { opacity: [0.4, 0.72, 0.4] } : { opacity: 1 }}
      transition={isSent ? { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.3 }}
    >
      {/* Expanding serene halo on read */}
      {isRead && (
        <motion.circle
          cx={9}
          cy={9}
          r={5.2}
          strokeWidth={1.1}
          initial={{ scale: 0.9, opacity: 0.65 }}
          animate={{ scale: 1.45, opacity: 0 }}
          transition={{ duration: 2, repeat: Infinity, repeatDelay: 1.2, ease: 'easeOut' }}
          style={{ transformOrigin: '9px 9px', stroke: 'var(--status-read)' }}
        />
      )}

      {/* Outer lunar disc / ring */}
      <motion.circle
        cx={9}
        cy={9}
        r={5}
        initial={false}
        animate={{ fillOpacity: isRead ? 1 : 0 }}
        transition={{ duration: 0.4 }}
        strokeWidth={1.3}
        style={{
          stroke: isRead ? 'var(--status-read)' : 'currentColor',
          fill: 'var(--status-read)',
          transition: 'stroke 0.35s ease',
        }}
      />

      {/* Half-moon fill on delivered */}
      <motion.path
        d="M 9 4 A 5 5 0 0 1 9 14 Z"
        initial={false}
        animate={{ opacity: isDelivered ? 0.85 : 0 }}
        transition={{ duration: 0.35 }}
        fill="currentColor"
      />

      {/* Inner glint on read */}
      <motion.circle
        cx={10.8}
        cy={7.2}
        initial={false}
        animate={isRead ? { r: 1.05, opacity: 0.85 } : { r: 0, opacity: 0 }}
        transition={{ duration: 0.25 }}
        fill="#ffffff"
      />
    </motion.svg>
  )
}

function PulseGlyph({ status, size }) {
  const isSent = status === 'sent'
  const isDelivered = status === 'delivered'
  const isRead = status === 'read'

  const w = Math.round(size * 1.25)
  const h = Math.round(size * 0.8)

  return (
    <svg
      viewBox="0 0 22 14"
      width={w}
      height={h}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Expanding acknowledgement ring when read */}
      {isRead && (
        <motion.circle
          cx={11}
          cy={7}
          r={3.2}
          strokeWidth={1.25}
          initial={{ scale: 0.75, opacity: 0.8 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 0.9, ease: 'easeOut' }}
          style={{ transformOrigin: '11px 7px', stroke: 'var(--status-read)' }}
        />
      )}

      {/* Primary dot */}
      <motion.circle
        cy={7}
        initial={false}
        animate={
          isSent
            ? { cx: 11, r: [1.8, 2.35, 1.8], opacity: [0.45, 0.8, 0.45] }
            : isDelivered
              ? { cx: 7.4, r: 2.15, opacity: 0.9 }
              : { cx: 11, r: 2.75, opacity: 1 }
        }
        transition={
          isSent
            ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
            : { type: 'spring', stiffness: 320, damping: 24 }
        }
        style={{ fill: isRead ? 'var(--status-read)' : 'currentColor', transition: 'fill 0.35s ease' }}
      />

      {/* Second dot appears on delivered, merges on read */}
      <motion.circle
        cy={7}
        initial={false}
        animate={
          isDelivered
            ? { cx: 14.6, r: 2.15, opacity: 0.9 }
            : { cx: 11, r: 0, opacity: 0 }
        }
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        style={{ fill: isRead ? 'var(--status-read)' : 'currentColor', transition: 'fill 0.35s ease' }}
      />
    </svg>
  )
}

export default function ReadStatus({ status = 'read', style = 'iris', size = 16 }) {
  const label = status === 'read' ? 'Seen' : status === 'delivered' ? 'Delivered' : 'Sent'

  return (
    <span
      title={label}
      aria-label={`Message ${label.toLowerCase()}`}
      className="inline-flex shrink-0 items-center justify-center align-middle select-none"
    >
      {style === 'lunar' ? (
        <LunarGlyph status={status} size={size} />
      ) : style === 'pulse' ? (
        <PulseGlyph status={status} size={size} />
      ) : (
        <IrisGlyph status={status} size={size} />
      )}
    </span>
  )
}

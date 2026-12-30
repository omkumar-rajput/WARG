import { motion } from 'framer-motion'

/**
 * Cute tiny anime-style panda status indicator (replaces ticks):
 * - sent: sleeping panda with closed eyes + floating tiny z
 * - delivered: just woke up panda with sleepy eyes + gentle wiggle
 * - read: energetic happy panda with sparkling eyes + rosy cheeks + cheerful hop
 */
export default function PandaStatus({ status = 'read', size = 20 }) {
  const isSent = status === 'sent'
  const isDelivered = status === 'delivered'
  const isRead = status === 'read'

  return (
    <motion.span
      key={status}
      initial={{ scale: 0.75, opacity: 0.6 }}
      animate={
        isRead
          ? { scale: [1, 1.16, 1], y: [0, -2, 0], opacity: 1 }
          : isDelivered
            ? { scale: 1, rotate: [0, -8, 8, 0], opacity: 1 }
            : { scale: [1, 1.04, 1], opacity: 0.9 }
      }
      transition={
        isRead
          ? { duration: 1.6, repeat: Infinity, repeatDelay: 1.8, ease: 'easeInOut' }
          : isDelivered
            ? { duration: 1.2, repeat: Infinity, repeatDelay: 2.2, ease: 'easeInOut' }
            : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
      }
      title={isRead ? 'Read' : isDelivered ? 'Delivered' : 'Sent'}
      aria-label={isRead ? 'Message read' : isDelivered ? 'Message delivered' : 'Message sent'}
      className="inline-flex shrink-0 items-center justify-center align-middle select-none"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Ears */}
        <circle cx="8" cy="8.5" r="4.5" fill="#1f2937" />
        <circle cx="24" cy="8.5" r="4.5" fill="#1f2937" />
        <circle cx="8" cy="8.5" r="2" fill="#4b5563" />
        <circle cx="24" cy="8.5" r="2" fill="#4b5563" />

        {/* Head */}
        <ellipse cx="16" cy="17.5" rx="11.5" ry="10.2" fill="#f8fafc" stroke="#1f2937" strokeWidth="1.6" />

        {/* Eye patches */}
        <ellipse cx="11.5" cy="17" rx="3.4" ry="2.8" transform="rotate(-12 11.5 17)" fill="#1f2937" />
        <ellipse cx="20.5" cy="17" rx="3.4" ry="2.8" transform="rotate(12 20.5 17)" fill="#1f2937" />

        {/* Eyes by state */}
        {isSent && (
          <>
            {/* Sleeping closed eyes */}
            <path d="M9.7 17.2C10.5 18.2 12.2 18.2 13 17.2" stroke="#f8fafc" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M19 17.2C19.8 18.2 21.5 18.2 22.3 17.2" stroke="#f8fafc" strokeWidth="1.3" strokeLinecap="round" />
            {/* Tiny calm nose + sleepy mouth */}
            <ellipse cx="16" cy="20.5" rx="1.6" ry="1.1" fill="#1f2937" />
            <circle cx="16" cy="22.8" r="0.9" fill="#64748b" />
            {/* Floating tiny Zzz */}
            <motion.text
              x="25"
              y="10"
              fontSize="7"
              fontWeight="800"
              fill="#94a3b8"
              animate={{ opacity: [0.2, 1, 0.2], y: [10, 6, 4] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              z
            </motion.text>
          </>
        )}

        {isDelivered && (
          <>
            {/* Just woke up sleepy blink eyes */}
            <motion.g
              animate={{ scaleY: [1, 0.25, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 0.8 }}
              style={{ transformOrigin: '16px 17px' }}
            >
              <circle cx="11.6" cy="17" r="1.25" fill="#f8fafc" />
              <circle cx="20.4" cy="17" r="1.25" fill="#f8fafc" />
            </motion.g>
            {/* Tiny nose + neutral mouth */}
            <ellipse cx="16" cy="20.4" rx="1.6" ry="1.1" fill="#1f2937" />
            <path d="M14.5 22.8Q16 23.4 17.5 22.8" stroke="#1f2937" strokeWidth="1.2" strokeLinecap="round" />
          </>
        )}

        {isRead && (
          <>
            {/* Fully awake energetic anime sparkle eyes */}
            <circle cx="11.6" cy="16.8" r="1.55" fill="#f8fafc" />
            <circle cx="12.1" cy="16.3" r="0.65" fill="#34d399" />
            <circle cx="20.4" cy="16.8" r="1.55" fill="#f8fafc" />
            <circle cx="20.9" cy="16.3" r="0.65" fill="#34d399" />
            {/* Rosy cute cheeks */}
            <ellipse cx="8.8" cy="20.6" rx="1.8" ry="1" fill="#fda4af" opacity="0.85" />
            <ellipse cx="23.2" cy="20.6" rx="1.8" ry="1" fill="#fda4af" opacity="0.85" />
            {/* Happy smile */}
            <ellipse cx="16" cy="20.2" rx="1.5" ry="1" fill="#1f2937" />
            <path d="M13.8 22.2Q16 24.4 18.2 22.2" stroke="#1f2937" strokeWidth="1.35" strokeLinecap="round" fill="none" />
          </>
        )}
      </svg>
    </motion.span>
  )
}

import { motion, AnimatePresence } from 'framer-motion'

/**
 * 3-stage real 3D egg-hatching read status (Microsoft Fluent UI 3D Emoji assets, MIT):
 * - sent:      /status/egg_3d.png           (full egg, gently wobbling)
 * - delivered: /status/hatching_chick_3d.png (half-cracked egg with chick peeking out)
 * - read:      /status/baby_chick_3d.png     (full hatched chick, joyful hop)
 */
const STAGES = {
  sent: {
    src: '/status/egg_3d.png',
    label: 'Sent',
    animate: { rotate: [0, -6, 6, -3, 0], scale: 1 },
    transition: { duration: 1.6, repeat: Infinity, repeatDelay: 1.6, ease: 'easeInOut' },
  },
  delivered: {
    src: '/status/hatching_chick_3d.png',
    label: 'Delivered',
    animate: { rotate: [0, -5, 5, 0], y: [0, -1.5, 0], scale: 1 },
    transition: { duration: 1.1, repeat: Infinity, repeatDelay: 1.8, ease: 'easeInOut' },
  },
  read: {
    src: '/status/baby_chick_3d.png',
    label: 'Seen',
    animate: { y: [0, -2.5, 0], scale: [1, 1.1, 1], rotate: [0, -4, 4, 0] },
    transition: { duration: 0.9, repeat: Infinity, repeatDelay: 2.4, ease: 'easeInOut' },
  },
}

export default function ReadStatus({ status = 'read', size = 18 }) {
  const stage = STAGES[status] || STAGES.read

  return (
    <span
      title={stage.label}
      aria-label={`Message ${stage.label.toLowerCase()}`}
      className="inline-flex shrink-0 items-center justify-center align-middle select-none"
      style={{ width: size, height: size }}
    >
      <AnimatePresence mode="wait">
        <motion.img
          key={status}
          src={stage.src}
          alt={stage.label}
          draggable={false}
          width={size}
          height={size}
          initial={{ scale: 0.55, opacity: 0, y: 2 }}
          animate={{ ...stage.animate, opacity: 1, y: stage.animate.y ?? 0 }}
          exit={{ scale: 0.55, opacity: 0, y: -2 }}
          transition={{
            opacity: { duration: 0.16 },
            scale: stage.transition,
            rotate: stage.transition,
            y: stage.transition,
          }}
          className="h-full w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
        />
      </AnimatePresence>
    </span>
  )
}

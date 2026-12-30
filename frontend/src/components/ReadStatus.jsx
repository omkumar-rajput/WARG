/**
 * 3-stage real 3D egg-hatching read status (Microsoft Fluent UI 3D Emoji, MIT).
 * Plain <img> with zero transition delay so every event updates instantaneously:
 * - sent:      /status/egg_3d.png            (full egg)
 * - delivered: /status/hatching_chick_3d.png (half-cracked egg with chick)
 * - read:      /status/baby_chick_3d.png     (full hatched chick)
 */
const STAGES = {
  sent: { src: '/status/egg_3d.png', label: 'Sent' },
  delivered: { src: '/status/hatching_chick_3d.png', label: 'Delivered' },
  read: { src: '/status/baby_chick_3d.png', label: 'Seen' },
}

export default function ReadStatus({ status = 'read', size = 18 }) {
  const stage = STAGES[status] || STAGES.read

  return (
    <img
      src={stage.src}
      alt={stage.label}
      title={stage.label}
      draggable={false}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="inline-block shrink-0 align-middle object-contain select-none"
    />
  )
}

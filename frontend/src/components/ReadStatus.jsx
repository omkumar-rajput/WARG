/**
 * Authentic WhatsApp-style double-tick indicator with subtle neon cyan-blue read shift:
 * - sent:      single subtle checkmark
 * - delivered: double subtle checkmarks
 * - read:      double WhatsApp cyan-blue checkmarks (#53bdeb) with a gentle glow
 */
export default function ReadStatus({ status = 'read', size = 16 }) {
  const isSent = status === 'sent'
  const isRead = status === 'read'
  const color = isRead ? 'var(--status-read)' : 'currentColor'
  const label = isRead ? 'Read' : isSent ? 'Sent' : 'Delivered'

  const style = {
    color,
    filter: isRead ? 'var(--status-read-glow)' : undefined,
  }

  if (isSent) {
    return (
      <span title={label} aria-label="Message sent" className="inline-flex shrink-0 items-center" style={style}>
        <svg viewBox="0 0 12 11" width={Math.round(size * 0.78)} height={Math.round(size * 0.72)} fill="none">
          <path
            d="M11.1 1.6L4.5 9.2L1.2 5.9"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    )
  }

  return (
    <span
      title={label}
      aria-label={`Message ${label.toLowerCase()}`}
      className="inline-flex shrink-0 items-center"
      style={style}
    >
      <svg viewBox="0 0 16 11" width={size} height={Math.round(size * 0.72)} fill="none">
        {/* Authentic WhatsApp double-check geometry */}
        <path
          d="M11.1 1.6L4.5 9.2L1.2 5.9"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14.8 1.6L8.2 9.2L6.6 7.6"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

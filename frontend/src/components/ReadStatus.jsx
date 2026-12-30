/**
 * Clean WhatsApp-style tick status indicator with TWO complete full checkmarks:
 * - sent:      single subtle full checkmark
 * - delivered: double subtle full checkmarks
 * - read:      double solid dark-blue full checkmarks (--status-read)
 */
export default function ReadStatus({ status = 'read', size = 15 }) {
  const isSent = status === 'sent'
  const isRead = status === 'read'
  const color = isRead ? 'var(--status-read)' : 'currentColor'
  const label = isRead ? 'Read' : isSent ? 'Sent' : 'Delivered'

  if (isSent) {
    return (
      <span
        title={label}
        aria-label="Message sent"
        className="inline-flex shrink-0 items-center"
        style={{ color }}
      >
        <svg viewBox="0 0 16 14" width={size} height={Math.round(size * 0.88)} fill="none">
          <path
            d="M2 7.5L6 11.5L14 2.5"
            stroke="currentColor"
            strokeWidth="2.1"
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
      style={{ color }}
    >
      <svg viewBox="0 0 24 14" width={Math.round(size * 1.45)} height={Math.round(size * 0.88)} fill="none">
        {/* First complete checkmark */}
        <path
          d="M1.5 7.5L5.5 11.5L13.5 2.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Second complete full checkmark */}
        <path
          d="M9.5 7.5L13.5 11.5L21.5 2.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

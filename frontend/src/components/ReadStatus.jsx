import { Check, CheckCheck } from 'lucide-react'

/**
 * Clean WhatsApp-style tick status indicator:
 * - sent:      single subtle check
 * - delivered: double subtle check
 * - read:      double sky-blue check (--status-read)
 */
export default function ReadStatus({ status = 'read', size = 14 }) {
  if (status === 'sent') {
    return (
      <span title="Sent" aria-label="Message sent" className="inline-flex shrink-0 items-center">
        <Check style={{ width: size, height: size }} strokeWidth={2.2} />
      </span>
    )
  }

  const isRead = status === 'read'
  return (
    <span
      title={isRead ? 'Read' : 'Delivered'}
      aria-label={isRead ? 'Message read' : 'Message delivered'}
      className="inline-flex shrink-0 items-center"
      style={isRead ? { color: 'var(--status-read)' } : undefined}
    >
      <CheckCheck style={{ width: size, height: size }} strokeWidth={2.2} />
    </span>
  )
}

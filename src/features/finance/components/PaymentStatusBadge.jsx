import { StatusBadge } from '../../../components/ui'
import { paymentStatusOf } from '../utils/paymentFormat.js'

/** Payment status label (text always carries the meaning). Keep it separate from the order status badge. */
export default function PaymentStatusBadge({ status, className }) {
  const s = paymentStatusOf(status)
  return <StatusBadge tone={s.tone} className={className}>{s.label}</StatusBadge>
}

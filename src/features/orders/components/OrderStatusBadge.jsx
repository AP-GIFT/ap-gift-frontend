import { StatusBadge } from '../../../components/ui'
import { orderStatusOf } from '../utils/orderFormat.js'

/** Order lifecycle status only (payment, delivery and design have their own badges). */
export default function OrderStatusBadge({ status, className }) {
  const s = orderStatusOf(status)
  return <StatusBadge tone={s.tone} className={className}>{s.label}</StatusBadge>
}

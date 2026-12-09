import { formatMoney } from '../../../utils/format.js'
import { ITEM_TYPE_LABEL } from '../utils/orderFormat.js'

function priceText(amount) {
  return amount == null ? 'Quotation required' : formatMoney(amount)
}

/** Item snapshots of an order (prices as they were at checkout). */
export default function OrderItemsList({ items = [] }) {
  return (
    <ul className="flex flex-col divide-y divide-border">
      {items.map((item) => (
        <li key={item.itemReference} className="flex gap-3 py-3">
          {item.imageUrl
            ? <img src={item.imageUrl} alt="" className="h-14 w-14 shrink-0 rounded-input object-cover" />
            : <div className="h-14 w-14 shrink-0 rounded-input bg-cream" aria-hidden="true" />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap justify-between gap-2">
              <p className="font-semibold text-ink">{item.title}</p>
              <p className="text-small text-ink">{priceText(item.lineTotal)}</p>
            </div>
            <p className="text-caption text-muted">
              {ITEM_TYPE_LABEL[item.itemType]}
              {item.variantLabel ? ` · ${item.variantLabel}` : ''} · Qty {item.quantity}
              {item.unitPrice != null && item.quantity > 1 ? ` · ${formatMoney(item.unitPrice)} each` : ''}
            </p>
            {item.components.length > 0 && (
              <ul className="mt-1 text-caption text-muted">
                {item.components.map((c, i) => (
                  <li key={i}>{c.name}{c.variantLabel ? ` (${c.variantLabel})` : ''} × {c.quantity}{c.type === 'SPECIAL_ITEM' ? ' · special item' : ''}</li>
                ))}
              </ul>
            )}
            {item.customization.length > 0 && (
              <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-2 text-caption">
                {item.customization.map((c) => (
                  <div key={c.key} className="contents">
                    <dt className="text-muted">{c.label}</dt>
                    <dd className="text-ink">{c.fileUrl ? (c.fileName ?? 'Uploaded image') : c.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {item.details && <p className="mt-1 whitespace-pre-line text-caption text-muted">{item.details}</p>}
            {item.pendingCharges.length > 0 && <p className="mt-1 text-caption text-gold">Pending: {item.pendingCharges.join(', ')}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

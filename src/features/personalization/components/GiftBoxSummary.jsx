import { Button } from '../../../components/ui'
import ProductImage from '../../catalog/components/ProductImage.jsx'
import { money } from '../utils/cartFormat.js'
import QuantityStepper from './QuantityStepper.jsx'

/** "Your thoughtful gift box" side panel (C05.1 to C05.3). */
export default function GiftBoxSummary({ box, busy, onQuantity, onRemove, onContinue, continueLabel = 'Continue', onClear }) {
  const items = box?.items ?? []
  const specials = box?.specialItems ?? []
  return (
    <aside className="rounded-card bg-surface p-5 lg:sticky lg:top-36">
      <h2 className="font-display text-2xl">Your thoughtful gift box</h2>
      <p className="mt-1 text-caption text-rose">Items: {box?.unitCount ?? 0} of {box?.maxUnits ?? 12}</p>
      {items.length === 0 && specials.length === 0 && (
        <div className="mt-4 rounded-input bg-rose-pale p-4">
          <p className="text-small font-semibold text-rose">Every thoughtful gift starts somewhere.</p>
          <p className="mt-1 text-caption text-ink">Add your first item to get started.</p>
        </div>
      )}
      <ul className="mt-4 flex flex-col gap-4">
        {items.map((line) => (
          <li key={line.itemId} className="border-b border-border pb-4">
            <div className="flex gap-3">
              <ProductImage image={line.imageUrl ? { url: line.imageUrl } : null} alt={line.productName} className="h-12 w-12 shrink-0 rounded-input" />
              <div className="min-w-0 flex-1">
                <p className="text-small text-ink">{line.productName}</p>
                <p className="text-caption text-muted">{line.variantLabel}</p>
                <p className="text-caption text-rose">Each · {money(line.unitPrice)}</p>
                {line.issues.map((i) => <p key={i.code} className="text-caption text-danger">! {i.message}</p>)}
              </div>
            </div>
            {onQuantity && (
              <div className="mt-2 flex items-center justify-between">
                <QuantityStepper value={line.quantity} max={line.maxQuantity} disabled={busy}
                  onChange={(q) => onQuantity(line, q)} />
                <button type="button" className="text-small text-rose hover:underline" disabled={busy} onClick={() => onRemove(line)}>Remove</button>
              </div>
            )}
          </li>
        ))}
        {specials.map((s) => (
          <li key={s.itemId} className="border-b border-border pb-4">
            <p className="text-small text-ink">{s.itemName} × {s.quantity}</p>
            <p className="text-caption text-muted">Special item · owner checks sourcing</p>
            <p className="text-caption text-rose">Quote Required</p>
            {onRemove && <button type="button" className="mt-1 text-small text-rose hover:underline" disabled={busy} onClick={() => onRemove(s)}>Remove</button>}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between text-small">
        <span>Known item subtotal</span>
        <span className="text-rose">{money(box?.knownSubtotal ?? '0.00')}</span>
      </div>
      <p className="mt-2 text-caption text-muted">Packaging and customization costs: awaiting confirmation. Delivery: to be confirmed. Any quote-required item prices are confirmed separately.</p>
      <div className="mt-4 rounded-input bg-cream p-4">
        <p className="text-small">Final total</p>
        <p className="mt-1 text-body font-semibold text-rose">Awaiting owner quotation</p>
      </div>
      <p className="mt-3 text-caption text-muted">Your gift box will be reviewed by our team before the final price and delivery date are confirmed.</p>
      {onContinue && <Button className="mt-4 w-full" onClick={onContinue} disabled={busy || items.length === 0}>{continueLabel}</Button>}
      {onClear && <Button variant="ghost" className="mt-2 w-full text-rose" onClick={onClear} disabled={busy}>Clear Box</Button>}
    </aside>
  )
}

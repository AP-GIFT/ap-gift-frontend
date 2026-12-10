import { useState } from 'react'
import { Button, SelectField, TextArea, TextField } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import { CHARGE_TYPES } from '../utils/quotationFormat.js'
import { draftTotals, nextKey } from '../utils/quotationDraft.js'
import ProductPickerDialog from './ProductPickerDialog.jsx'


function AvailabilityCell({ line }) {
  const a = line.availability
  if (!a) return <span className="text-muted">Check after saving</span>
  if (!a.sellable) return <span className="text-danger">Not for sale</span>
  if (!a.tracked) return <span className="text-muted">{line.variantId ? 'Made to order' : 'Special item'}</span>
  return <span className={a.sufficient ? 'text-ink' : 'text-danger'}>{a.available}{a.sufficient ? '' : ' (short)'}</span>
}

/** A05 quotation items, charges, proposed delivery and owner message. */
export default function QuotationEditor({ state, onChange, disabled, onCheckAvailability, checking }) {
  const [picker, setPicker] = useState(null) // { mode: 'replace', key } | { mode: 'add' }
  const set = (patch) => onChange({ ...state, ...patch })
  const setLine = (key, patch) => set({ lines: state.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) })
  const setCharge = (key, patch) => set({ charges: state.charges.map((c) => (c.key === key ? { ...c, ...patch } : c)) })
  const totals = draftTotals(state)

  function picked(choice) {
    if (picker.mode === 'replace') {
      setLine(picker.key, { variantId: choice.variantId, title: choice.title, unitPrice: choice.unitPrice, substitution: true, availability: null })
    } else {
      set({ lines: [...state.lines, { key: nextKey(), sourceItemReference: null, variantId: choice.variantId, title: choice.title, requestedQuantity: null, quantity: '1', unitPrice: choice.unitPrice, note: '', substitution: true, availability: null }] })
    }
    setPicker(null)
  }

  const usedTypes = new Set(state.charges.map((c) => c.type))
  return (
    <div className="flex flex-col gap-6">
      <section>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-small">
            <thead>
              <tr className="bg-rose-pale text-left text-caption text-ink">
                <th className="rounded-l-input px-3 py-2 font-medium">Product</th>
                <th className="px-2 py-2 text-right font-medium">Requested Qty</th>
                <th className="px-2 py-2 text-right font-medium">Available Stock</th>
                <th className="px-2 py-2 text-right font-medium">Confirmed Qty</th>
                <th className="px-2 py-2 text-right font-medium">Unit Selling Price</th>
                <th className="px-2 py-2 text-right font-medium">Subtotal</th>
                <th className="rounded-r-input px-2 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {state.lines.map((l) => (
                <tr key={l.key} className="align-top">
                  <td className="px-3 py-3">
                    <p className="font-semibold text-ink">{l.title}</p>
                    {l.substitution && <p className="text-caption text-gold">{l.sourceItemReference ? 'Proposed alternative' : 'Added sourcing item'}</p>}
                    <input aria-label={`Note for ${l.title}`} disabled={disabled} maxLength={500} placeholder="Note for the customer (optional)"
                      className="mt-1 w-full rounded-input border border-border bg-surface px-2 py-1 text-caption" value={l.note} onChange={(e) => setLine(l.key, { note: e.target.value })} />
                  </td>
                  <td className="px-2 py-3 text-right">{l.requestedQuantity ?? '-'}</td>
                  <td className="px-2 py-3 text-right"><AvailabilityCell line={l} /></td>
                  <td className="px-2 py-3 text-right">
                    <input aria-label={`Confirmed quantity for ${l.title}`} type="number" min="1" max="999" disabled={disabled}
                      className="w-20 rounded-input border border-border bg-cream px-2 py-1 text-right" value={l.quantity} onChange={(e) => setLine(l.key, { quantity: e.target.value, availability: null })} />
                  </td>
                  <td className="px-2 py-3 text-right">
                    <input aria-label={`Unit selling price for ${l.title}`} type="number" min="0" step="0.01" disabled={disabled}
                      className="w-28 rounded-input border border-border bg-cream px-2 py-1 text-right" value={l.unitPrice} onChange={(e) => setLine(l.key, { unitPrice: e.target.value })} />
                  </td>
                  <td className="px-2 py-3 text-right">{formatMoney((Number(l.unitPrice || 0) * Number(l.quantity || 0)).toFixed(2))}</td>
                  <td className="px-2 py-3 text-right">
                    {!disabled && (
                      <div className="flex flex-col items-end gap-1">
                        {l.sourceItemReference && <button type="button" className="text-caption text-rose" onClick={() => setPicker({ mode: 'replace', key: l.key })}>Propose Alternative</button>}
                        {state.lines.length > 1 && <button type="button" className="text-caption text-danger" onClick={() => set({ lines: state.lines.filter((x) => x.key !== l.key) })}>Remove</button>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
          <span className="text-small text-muted">Product subtotal</span>
          <span className="text-xl font-semibold">{formatMoney(totals.itemsSubtotal)}</span>
        </div>
        {!disabled && (
          <div className="mt-3 flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setPicker({ mode: 'add' })}>Add Sourcing Item</Button>
          </div>
        )}
        <p className="mt-2 text-caption text-muted">Any change to products, quantities, prices or delivery terms after sending needs a new version that the customer accepts.</p>
      </section>

      <section>
        <h3 className="text-xl">Packaging, customization and delivery charges</h3>
        <ul className="mt-2 flex flex-col gap-2">
          {state.charges.map((c) => (
            <li key={c.key} className="grid gap-2 sm:grid-cols-[180px_1fr_140px_auto] sm:items-end">
              <SelectField label="Charge" value={c.type} disabled={disabled} onChange={(e) => setCharge(c.key, { type: e.target.value })}
                options={CHARGE_TYPES.filter((t) => t.value === c.type || t.value !== 'DELIVERY' || !usedTypes.has('DELIVERY'))} />
              <TextField label="Label shown to the customer" value={c.label ?? ''} maxLength={120} disabled={disabled} onChange={(e) => setCharge(c.key, { label: e.target.value })} />
              <TextField label="Amount (LKR)" type="number" min="0" step="0.01" value={c.amount} disabled={disabled} onChange={(e) => setCharge(c.key, { amount: e.target.value })} />
              {!disabled && <Button variant="ghost" size="sm" onClick={() => set({ charges: state.charges.filter((x) => x.key !== c.key) })}>Remove</Button>}
            </li>
          ))}
        </ul>
        {!disabled && (
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => {
            const type = ['PACKAGING', 'CUSTOMIZATION', 'OUTSOURCING', 'DELIVERY', 'OTHER'].find((t) => !usedTypes.has(t)) ?? 'OTHER'
            set({ charges: [...state.charges, { key: nextKey(), type, label: CHARGE_TYPES.find((t) => t.value === type).label, amount: '' }] })
          }}>Add Charge</Button>
        )}
      </section>

      <section>
        <h3 className="text-xl">Proposed delivery and owner message</h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_160px_auto] sm:items-start">
          <TextField label="Proposed delivery date" type="date" value={state.proposedDeliveryDate} disabled={disabled} onChange={(e) => set({ proposedDeliveryDate: e.target.value })} />
          <TextField label="Extra preparation days" type="number" min="0" max="60" value={state.extraPreparationDays} disabled={disabled}
            hint="Outsourced lead time" onChange={(e) => set({ extraPreparationDays: e.target.value })} />
          <Button variant="secondary" className="sm:mt-8" loading={checking} onClick={onCheckAvailability}>Check Availability</Button>
        </div>
        <p className="mt-2 text-caption text-muted">Sundays, holidays and closed dates are unavailable. Delivery area rules come from Delivery settings.</p>
        <TextArea label="Owner message shown to the customer" rows={3} maxLength={1000} className="mt-3" value={state.ownerMessage} disabled={disabled} onChange={(e) => set({ ownerMessage: e.target.value })} />
      </section>

      <ProductPickerDialog open={picker != null} allowManual={picker?.mode === 'add'}
        title={picker?.mode === 'add' ? 'Add sourcing item' : 'Propose an alternative product'}
        onClose={() => setPicker(null)} onPick={picked} />
    </div>
  )
}

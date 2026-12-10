import { Fragment, useState } from 'react'
import { Button, SelectField, TextArea, TextField } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import { CHARGE_TYPES } from '../utils/quotationFormat.js'
import {
  draftTotals,
  giftBoxComponentLine,
  giftBoxComponentTitle,
  giftBoxComponentUnitPrice,
  nextKey,
} from '../utils/quotationDraft.js'
import ProductPickerDialog from './ProductPickerDialog.jsx'


function AvailabilityCell({ line }) {
  const a = line.availability
  if (!a) return <span className="text-muted">Check after saving</span>
  if (!a.sellable) return <span className="text-danger">Not for sale</span>
  if (!a.tracked) return <span className="text-muted">{line.variantId ? 'Made to order' : 'Special item'}</span>
  return <span className={a.sufficient ? 'text-ink' : 'text-danger'}>{a.available}{a.sufficient ? '' : ' (short)'}</span>
}

/** A05 quotation items, charges, proposed delivery and owner message. */
export default function QuotationEditor({ state, orderItems = [], onChange, disabled, onCheckAvailability, checking }) {
  const [picker, setPicker] = useState(null) // { mode: 'replace', key } | { mode: 'add' | 'add-to-gift-box', sourceItemReference }
  const [collapsedBoxes, setCollapsedBoxes] = useState({})
  const set = (patch) => onChange({ ...state, ...patch })
  const setLine = (key, patch) => set({ lines: state.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) })
  const setCharge = (key, patch) => set({ charges: state.charges.map((c) => (c.key === key ? { ...c, ...patch } : c)) })
  const totals = draftTotals(state)

  function picked(choice) {
    if (picker.mode === 'replace') {
      setLine(picker.key, { variantId: choice.variantId, title: choice.title, unitPrice: choice.unitPrice, substitution: true, availability: null })
    } else {
      set({ lines: [...state.lines, {
        key: nextKey(),
        sourceItemReference: picker.sourceItemReference ?? null,
        variantId: choice.variantId,
        title: choice.title,
        requestedQuantity: null,
        quantity: '1',
        unitPrice: choice.unitPrice,
        note: '',
        substitution: true,
        availability: null,
      }] })
    }
    setPicker(null)
  }

  const usedTypes = new Set(state.charges.map((c) => c.type))
  const giftBoxes = new Map(orderItems.filter((item) => item.itemType === 'GIFT_BOX').map((item) => [item.itemReference, item]))
  const rows = []
  const handledBoxes = new Set()
  for (const line of state.lines) {
    const giftBox = giftBoxes.get(line.sourceItemReference)
    if (giftBox) {
      if (!handledBoxes.has(giftBox.itemReference)) {
        handledBoxes.add(giftBox.itemReference)
        rows.push({ type: 'gift-box', giftBox, lines: state.lines.filter((item) => item.sourceItemReference === giftBox.itemReference) })
      }
    } else {
      rows.push({ type: 'line', line })
    }
  }
  for (const giftBox of giftBoxes.values()) {
    if (!handledBoxes.has(giftBox.itemReference)) {
      handledBoxes.add(giftBox.itemReference)
      rows.push({ type: 'gift-box', giftBox, lines: [] })
    }
  }

  const requestedQuantity = (line, giftBox) => {
    const component = giftBox?.components.find((item) => item.variantId != null && item.variantId === line.variantId)
    return component?.quantity ?? line.requestedQuantity ?? '-'
  }

  const isComponentQuoted = (component, giftBox, lines) => {
    const title = giftBoxComponentTitle(component)
    return lines.some((line) =>
      line.sourceItemReference === giftBox.itemReference
      && (component.variantId != null
        ? line.variantId === component.variantId
        : line.variantId == null && line.title === title))
  }

  const lineRow = (line, giftBox) => (
    <tr key={line.key} className="align-top">
      <td className="px-3 py-3">
        <p className="font-semibold text-ink">{line.title}</p>
        {line.substitution && !giftBox && <p className="text-caption text-gold">{line.sourceItemReference ? 'Proposed alternative' : 'Added sourcing item'}</p>}
        <input aria-label={`Note for ${line.title}`} disabled={disabled} maxLength={500} placeholder="Note for the customer (optional)"
          className="mt-1 w-full rounded-input border border-border bg-surface px-2 py-1 text-caption" value={line.note} onChange={(e) => setLine(line.key, { note: e.target.value })} />
      </td>
      <td className="px-2 py-3 text-right">{requestedQuantity(line, giftBox)}</td>
      <td className="px-2 py-3 text-right"><AvailabilityCell line={line} /></td>
      <td className="px-2 py-3 text-right">
        <input aria-label={`Confirmed quantity for ${line.title}`} type="number" min="1" max="999" disabled={disabled}
          className="w-20 rounded-input border border-border bg-cream px-2 py-1 text-right" value={line.quantity} onChange={(e) => setLine(line.key, { quantity: e.target.value, availability: null })} />
      </td>
      <td className="px-2 py-3 text-right">
        <input aria-label={`Unit selling price for ${line.title}`} type="number" min="0" step="0.01" disabled={disabled}
          className="w-28 rounded-input border border-border bg-cream px-2 py-1 text-right" value={line.unitPrice} onChange={(e) => setLine(line.key, { unitPrice: e.target.value })} />
      </td>
      <td className="px-2 py-3 text-right">{formatMoney((Number(line.unitPrice || 0) * Number(line.quantity || 0)).toFixed(2))}</td>
      <td className="px-2 py-3 text-right">
        {!disabled && (
          <div className="flex flex-col items-end gap-1">
            {line.sourceItemReference && <button type="button" className="text-caption text-rose" onClick={() => setPicker({ mode: 'replace', key: line.key })}>{giftBox ? 'Change item' : 'Propose Alternative'}</button>}
            <button type="button" className="text-caption text-danger" onClick={() => set({ lines: state.lines.filter((item) => item.key !== line.key) })}>Remove</button>
          </div>
        )}
      </td>
    </tr>
  )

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
              {rows.map((row) => {
                if (row.type === 'line') return lineRow(row.line)
                const expanded = !collapsedBoxes[row.giftBox.itemReference]
                return (
                  <Fragment key={row.giftBox.itemReference}>
                    <tr className="bg-cream">
                      <td colSpan="7" className="px-3 py-2">
                        <button type="button" className="flex w-full items-center justify-between text-left font-semibold text-ink" onClick={() => setCollapsedBoxes((boxes) => ({ ...boxes, [row.giftBox.itemReference]: expanded }))}>
                          <span>{row.giftBox.title} · {row.lines.length} selected item{row.lines.length === 1 ? '' : 's'}</span>
                          <span aria-hidden="true" className="text-rose">{expanded ? '−' : '+'}</span>
                        </button>
                      </td>
                    </tr>
                    {expanded && row.lines.map((line) => lineRow(line, row.giftBox))}
                    {expanded && !disabled && (
                      <tr className="bg-cream/50">
                        <td colSpan="7" className="px-3 py-2">
                          <div className="flex flex-wrap items-end gap-3">
                            <SelectField
                              label="Customer-selected items"
                              value=""
                              className="min-w-64 flex-1"
                              options={[
                                { value: '', label: 'Choose an item from this gift box' },
                                ...row.giftBox.components.map((component, index) => {
                                  const quoted = isComponentQuoted(component, row.giftBox, row.lines)
                                  const price = giftBoxComponentUnitPrice(row.giftBox, component)
                                  return {
                                    value: String(index),
                                    label: `${giftBoxComponentTitle(component)} × ${component.quantity}${price ? ` · ${formatMoney(price)}` : ''}${quoted ? ' · Already in quotation' : ''}`,
                                    disabled: quoted,
                                  }
                                }),
                              ]}
                              onChange={(event) => {
                                if (event.target.value === '') return
                                const component = row.giftBox.components[Number(event.target.value)]
                                if (component && !isComponentQuoted(component, row.giftBox, row.lines)) {
                                  set({ lines: [...state.lines, giftBoxComponentLine(row.giftBox, component, row.giftBox.itemReference)] })
                                }
                              }}
                            />
                            <Button size="sm" variant="secondary" onClick={() => setPicker({ mode: 'add-to-gift-box', sourceItemReference: row.giftBox.itemReference })}>Add new item to this gift box</Button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
          <span className="text-small text-muted">Product subtotal</span>
          <span className="text-xl font-semibold">{formatMoney(totals.itemsSubtotal)}</span>
        </div>
        {!disabled && (
          <div className="mt-3 flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setPicker({ mode: 'add' })}>Add Separate Sourcing Item</Button>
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
        <p className="mt-2 text-caption text-muted">Delivery days, holidays, closed dates and area rules come from Delivery settings.</p>
        <TextArea label="Owner message shown to the customer" rows={3} maxLength={1000} className="mt-3" value={state.ownerMessage} disabled={disabled} onChange={(e) => set({ ownerMessage: e.target.value })} />
      </section>

      <ProductPickerDialog open={picker != null} allowManual={picker?.mode !== 'replace'}
        title={picker?.mode === 'add' ? 'Add separate sourcing item' : picker?.mode === 'add-to-gift-box' ? 'Add item to gift box' : 'Change selected item'}
        onClose={() => setPicker(null)} onPick={picked} />
    </div>
  )
}

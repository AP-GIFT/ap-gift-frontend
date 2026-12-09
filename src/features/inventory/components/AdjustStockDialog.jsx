import { useState } from 'react'
import { Alert, Button, Dialog, SelectField, TextArea, TextField } from '../../../components/ui'
import { adjustStock } from '../api/inventoryApi.js'
import { DECREASE_REASONS, INCREASE_REASONS, errorMessage } from '../utils/inventoryFormat.js'

/** Stock adjustment with reason, reference and note. Reserved units can never be adjusted away (backend rule). */
export default function AdjustStockDialog({ row, onClose, onSaved }) {
  const [direction, setDirection] = useState('INCREASE')
  const [form, setForm] = useState({ quantity: '', reason: 'OPENING_STOCK', reference: '', note: '', unitCost: '' })
  const [state, setState] = useState({ busy: false, error: null })
  const reasons = direction === 'INCREASE' ? INCREASE_REASONS : DECREASE_REASONS
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const quantity = Number(form.quantity)
  const change = direction === 'INCREASE' ? quantity : -quantity
  const validQty = Number.isInteger(quantity) && quantity > 0
  const tooMuch = direction === 'DECREASE' && validQty && quantity > row.availableQuantity

  async function submit(e) {
    e.preventDefault()
    if (!validQty || tooMuch) return
    setState({ busy: true, error: null })
    try {
      const updated = await adjustStock({
        variantId: row.variantId,
        quantityChange: change,
        reason: form.reason,
        reference: form.reference.trim() || null,
        note: form.note.trim() || null,
        unitCost: direction === 'INCREASE' && form.unitCost !== '' ? form.unitCost : null,
      })
      onSaved(updated)
    } catch (error) {
      setState({ busy: false, error })
    }
  }

  return (
    <Dialog open onClose={onClose} title="Adjust Stock">
      <p className="text-small text-muted">
        {row.productName} · {row.variantLabel} — on hand {row.onHandQuantity}, reserved {row.reservedQuantity}, available{' '}
        {row.availableQuantity}
      </p>
      <form onSubmit={submit} className="mt-4 grid gap-4">
        <div className="flex gap-2" role="radiogroup" aria-label="Adjustment direction">
          {[
            ['INCREASE', 'Add units'],
            ['DECREASE', 'Remove units'],
          ].map(([value, label]) => (
            <Button key={value} size="sm" variant={direction === value ? 'primary' : 'secondary'} aria-pressed={direction === value}
              onClick={() => {
                setDirection(value)
                setForm((f) => ({ ...f, reason: value === 'INCREASE' ? 'OPENING_STOCK' : 'DAMAGED' }))
              }}>
              {label}
            </Button>
          ))}
        </div>
        <TextField label="Quantity" type="number" min="1" step="1" required value={form.quantity} onChange={set('quantity')}
          error={tooMuch ? `Only ${row.availableQuantity} unit(s) are not reserved for confirmed orders.` : null} />
        <SelectField label="Reason" required value={form.reason} onChange={set('reason')} options={reasons} />
        {direction === 'INCREASE' && (
          <TextField label="Unit cost (LKR, optional)" type="number" min="0" step="0.01" value={form.unitCost} onChange={set('unitCost')}
            hint="Updates the moving average cost. Leave empty if unknown." />
        )}
        <TextField label="Reference (optional)" maxLength={60} value={form.reference} onChange={set('reference')} placeholder="e.g. count sheet 12" />
        <TextArea label={form.reason === 'OTHER' ? 'Note' : 'Note (optional)'} required={form.reason === 'OTHER'} maxLength={500} rows={3}
          value={form.note} onChange={set('note')} />
        {state.error && <Alert tone="error">{errorMessage(state.error)}</Alert>}
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={state.busy} disabled={!validQty || tooMuch}>Save Adjustment</Button>
        </div>
      </form>
    </Dialog>
  )
}

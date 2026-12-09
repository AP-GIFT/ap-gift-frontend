import { useState } from 'react'
import { Alert, Button, TextField } from '../../../components/ui'
import { recordReceipt } from '../api/inventoryApi.js'
import { errorMessage, newReceiptKey } from '../utils/inventoryFormat.js'

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date())

/**
 * Full or partial receiving. Only accepted units enter stock; damaged and missing units are recorded only.
 * One receipt key per form submission blocks double submits (the backend answers 409 DUPLICATE_RECEIPT).
 */
export default function ReceiveStockForm({ purchase, onReceived }) {
  const open = purchase.items.filter((i) => i.remainingQuantity > 0)
  const empty = () => Object.fromEntries(open.map((i) => [i.id, { accepted: '', damaged: '', missing: '' }]))
  const [lines, setLines] = useState(empty)
  const [receivedDate, setReceivedDate] = useState(today())
  const [notes, setNotes] = useState('')
  const [receiptKey, setReceiptKey] = useState(newReceiptKey)
  const [state, setState] = useState({ busy: false, error: null })

  const num = (v) => (v === '' ? 0 : Number(v))
  const rows = open.map((i) => {
    const l = lines[i.id] ?? { accepted: '', damaged: '', missing: '' }
    const values = [num(l.accepted), num(l.damaged), num(l.missing)]
    const total = values.reduce((a, b) => a + b, 0)
    const valid = values.every((v) => Number.isInteger(v) && v >= 0) && total <= i.remainingQuantity
    return { item: i, line: l, total, valid }
  })
  const anything = rows.some((r) => r.total > 0)
  const canSubmit = anything && rows.every((r) => r.valid)

  const set = (id, key, value) => setLines((ls) => ({ ...ls, [id]: { ...ls[id], [key]: value } }))
  const receiveAll = () =>
    setLines(Object.fromEntries(open.map((i) => [i.id, { accepted: String(i.remainingQuantity), damaged: '', missing: '' }])))

  async function submit(e) {
    e.preventDefault()
    if (!canSubmit) return
    setState({ busy: true, error: null })
    try {
      const updated = await recordReceipt(purchase.id, receiptKey, {
        receivedDate,
        notes: notes.trim() || null,
        lines: rows.filter((r) => r.total > 0).map((r) => ({
          purchaseItemId: r.item.id, acceptedQuantity: num(r.line.accepted), damagedQuantity: num(r.line.damaged), missingQuantity: num(r.line.missing),
        })),
      })
      setReceiptKey(newReceiptKey())
      setLines(empty())
      setNotes('')
      setState({ busy: false, error: null })
      onReceived(updated)
    } catch (error) {
      setState({ busy: false, error })
    }
  }

  if (open.length === 0) return null

  return (
    <form id="receive" onSubmit={submit} className="rounded-card border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">Record Received Stock</h2>
        <Button size="sm" variant="secondary" onClick={receiveAll}>Receive all remaining</Button>
      </div>
      <p className="mt-1 text-small text-muted">Accepted units are added to on-hand stock. Damaged or missing units are recorded but stay out of inventory.</p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left text-small">
          <thead className="bg-rose-pale">
            <tr>{['Product variant', 'Still expected', 'Accepted', 'Damaged', 'Missing'].map((h) => <th key={h} scope="col" className="px-3 py-2 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map(({ item, line, valid }) => (
              <tr key={item.id} className={valid ? '' : 'bg-danger-pale'}>
                <td className="px-3 py-2">{item.productName} · {item.variantLabel}</td>
                <td className="px-3 py-2">{item.remainingQuantity}</td>
                {['accepted', 'damaged', 'missing'].map((key) => (
                  <td key={key} className="px-3 py-2">
                    <input aria-label={`${key} units of ${item.productName}`} type="number" min="0" max={item.remainingQuantity} step="1" value={line[key]}
                      onChange={(e) => set(item.id, key, e.target.value)} className="h-10 w-24 rounded-input border border-border px-3" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.some((r) => !r.valid) && <p className="mt-2 text-caption text-danger">Accepted, damaged and missing units together cannot exceed the units still expected.</p>}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <TextField label="Received date" type="date" required max={today()} value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} />
        <TextField label="Notes (optional)" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      {state.error && <Alert tone="error" className="mt-4">{errorMessage(state.error)}</Alert>}
      <div className="mt-4 flex justify-end">
        <Button type="submit" loading={state.busy} disabled={!canSubmit}>Save Receipt</Button>
      </div>
    </form>
  )
}

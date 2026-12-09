import { useState } from 'react'
import { Alert, Button, Dialog, TextField } from '../../../components/ui'
import { updateStockSettings } from '../api/inventoryApi.js'
import { errorMessage } from '../utils/inventoryFormat.js'

/** Low-stock threshold and tracking switch for one variant. */
export default function ThresholdDialog({ row, onClose, onSaved }) {
  const [threshold, setThreshold] = useState(String(row.lowStockThreshold))
  const [tracked, setTracked] = useState(row.tracked)
  const [state, setState] = useState({ busy: false, error: null })
  const value = Number(threshold)
  const valid = Number.isInteger(value) && value >= 0 && value <= 100000

  async function submit(e) {
    e.preventDefault()
    if (!valid) return
    setState({ busy: true, error: null })
    try {
      onSaved(await updateStockSettings(row.variantId, { lowStockThreshold: value, tracked }))
    } catch (error) {
      setState({ busy: false, error })
    }
  }

  return (
    <Dialog open onClose={onClose} title="Edit Threshold">
      <p className="text-small text-muted">{row.productName} · {row.variantLabel}</p>
      <form onSubmit={submit} className="mt-4 grid gap-4">
        <TextField label="Low-stock threshold" type="number" min="0" step="1" required value={threshold}
          onChange={(e) => setThreshold(e.target.value)} hint="Marked low stock when available units are at or below this number."
          error={threshold !== '' && !valid ? 'Enter a whole number from 0.' : null} />
        <label className="flex items-center gap-3 text-small">
          <input type="checkbox" checked={tracked} onChange={(e) => setTracked(e.target.checked)} className="size-4 accent-rose" />
          Track stock for this variant
        </label>
        {!tracked && <p className="text-caption text-muted">Untracked variants are sold without stock checks (for example items bought on demand).</p>}
        {state.error && <Alert tone="error">{errorMessage(state.error)}</Alert>}
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={state.busy} disabled={!valid}>Save</Button>
        </div>
      </form>
    </Dialog>
  )
}

import { useState } from 'react'
import { Alert, Button, Dialog, Spinner } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate } from '../../../utils/format.js'
import { fetchMovements } from '../api/inventoryApi.js'
import { MOVEMENT_TYPES, actorLabel, money, reasonLabel, signed } from '../utils/inventoryFormat.js'

/** Auditable stock movement history of one variant (newest first). */
export default function MovementHistoryDialog({ row, onClose }) {
  const [page, setPage] = useState(0)
  const movements = useRemote(() => fetchMovements(row.variantId, page, 10), `${row.variantId}:${page}`)
  const data = movements.data

  return (
    <Dialog open onClose={onClose} title="Stock Movement History" className="w-[min(56rem,calc(100vw-2rem))]">
      <p className="text-small text-muted">{row.productName} · {row.variantLabel} · {row.sku}</p>
      {movements.error && <Alert tone="error" className="mt-4">{movements.error.message}</Alert>}
      {!data && !movements.error && <Spinner className="mt-6" />}
      {data && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-small">
            <thead className="bg-rose-pale">
              <tr>
                {['Date', 'Movement', 'On hand', 'Reserved', 'Reason / note', 'Reference', 'Unit cost', 'By'].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.content.map((m) => (
                <tr key={m.id}>
                  <td className="px-3 py-2 whitespace-nowrap">{formatDate(m.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td className="px-3 py-2">{MOVEMENT_TYPES[m.type] ?? m.type}</td>
                  <td className="px-3 py-2">{signed(m.onHandChange)} → {m.onHandAfter}</td>
                  <td className="px-3 py-2">{signed(m.reservedChange)} → {m.reservedAfter}</td>
                  <td className="px-3 py-2">{[reasonLabel(m.reason), m.note].filter(Boolean).join(' · ') || '—'}</td>
                  <td className="px-3 py-2">{m.referenceId ?? '—'}</td>
                  <td className="px-3 py-2">{money(m.unitCost)}</td>
                  <td className="px-3 py-2 text-muted">{actorLabel(m.createdBy)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.content.length === 0 && <p className="p-6 text-center text-small text-muted">No stock movements yet.</p>}
          <div className="mt-3 flex items-center justify-between text-small text-muted">
            <span>{data.totalElements} movements · Page {data.page + 1} of {Math.max(1, data.totalPages)}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button size="sm" variant="ghost" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </div>
        </div>
      )}
      <div className="mt-4 flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>
    </Dialog>
  )
}

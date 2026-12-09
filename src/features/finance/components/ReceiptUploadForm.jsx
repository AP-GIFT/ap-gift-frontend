import { useEffect, useId, useRef, useState } from 'react'
import { Alert, Button, Card, TextField } from '../../../components/ui'
import { cn } from '../../../utils/cn.js'
import { formatMoney } from '../../../utils/format.js'
import {
  RECEIPT_TYPES,
  amountProblem,
  newIdempotencyKey,
  receiptProblem,
  todayInColombo,
} from '../utils/paymentFormat.js'

/**
 * C08 Bank Transfer Receipt: transfer information plus a receipt file, with validation and upload errors.
 *
 * Props
 * - orderReference, amountDue: shown for context; amountDue pre-fills the amount
 * - onSubmit({ file, amountTransferred, transactionReference, paymentDate, idempotencyKey }) -> Promise<proof>
 *   (Module 4 passes submitPaymentProof bound to the order). Rejections use the shared API error shape.
 * - onSubmitted(proof): called after the server accepted the receipt
 */
export default function ReceiptUploadForm({ orderReference, amountDue, onSubmit, onSubmitted }) {
  const fileId = useId()
  const [form, setForm] = useState({ amountTransferred: amountDue ?? '', transactionReference: '', paymentDate: '' })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [errors, setErrors] = useState({})
  const [state, setState] = useState({ busy: false, error: null })
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey)
  const [dragging, setDragging] = useState(false)

  const previewRef = useRef(null)
  useEffect(() => () => previewRef.current && URL.revokeObjectURL(previewRef.current), [])

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setIdempotencyKey(newIdempotencyKey()) // changed details are a new submission
  }

  const pick = (picked) => {
    if (!picked) return
    const problem = receiptProblem(picked)
    setErrors((e) => ({ ...e, file: problem }))
    if (!problem) {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
      previewRef.current = picked.type.startsWith('image/') ? URL.createObjectURL(picked) : null
      setPreview(previewRef.current)
      setFile(picked)
      setIdempotencyKey(newIdempotencyKey())
    }
  }

  function validate() {
    const today = todayInColombo()
    const next = {
      amountTransferred: amountProblem(form.amountTransferred),
      transactionReference: form.transactionReference.trim() ? null : 'Enter the transaction reference from your bank.',
      paymentDate: !form.paymentDate
        ? 'Enter the date of the transfer.'
        : form.paymentDate > today
          ? 'The payment date cannot be in the future.'
          : null,
      file: receiptProblem(file),
    }
    setErrors(next)
    return !Object.values(next).some(Boolean)
  }

  async function submit(event) {
    event.preventDefault()
    if (!validate()) return
    setState({ busy: true, error: null })
    try {
      const proof = await onSubmit({
        file,
        amountTransferred: form.amountTransferred.trim(),
        transactionReference: form.transactionReference.trim(),
        paymentDate: form.paymentDate,
        idempotencyKey,
      })
      setState({ busy: false, error: null })
      onSubmitted?.(proof)
    } catch (error) {
      const fieldErrors = Object.fromEntries((error.fieldErrors ?? []).map((f) => [f.field, f.message]))
      setErrors((e) => ({ ...e, ...fieldErrors }))
      setState({ busy: false, error })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Card className="flex flex-col gap-4">
        <h2 className="text-2xl">Transfer information</h2>
        {state.error && (
          <Alert tone="error" title="Your receipt was not submitted">
            {state.error.message} Your details are still here; please try again.
          </Alert>
        )}
        {orderReference && (
          <p className="text-small text-muted">
            Order reference <span className="font-medium text-ink">{orderReference}</span>
            {amountDue != null && <> · Amount due <span className="font-medium text-ink">{formatMoney(amountDue)}</span></>}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Amount transferred (LKR)" inputMode="decimal" required value={form.amountTransferred}
            onChange={set('amountTransferred')} error={errors.amountTransferred} />
          <TextField label="Transaction reference" required maxLength={100} value={form.transactionReference}
            onChange={set('transactionReference')} error={errors.transactionReference} />
          <TextField label="Payment date" type="date" required max={todayInColombo()} value={form.paymentDate}
            onChange={set('paymentDate')} error={errors.paymentDate} />
        </div>
        <div>
          <label htmlFor={fileId} className="text-label text-ink">
            Payment receipt upload<span className="text-rose"> *</span>
          </label>
          <div
            className={cn(
              'mt-2 flex min-h-28 flex-col justify-center gap-2 rounded-input border border-dashed bg-surface p-4 text-small',
              dragging ? 'border-rose bg-rose-pale' : errors.file ? 'border-danger' : 'border-border',
            )}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              pick(e.dataTransfer.files?.[0])
            }}
          >
            {file ? (
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-ink">✓ {file.name}</p>
                <label htmlFor={fileId} className="cursor-pointer text-rose hover:underline">Replace</label>
              </div>
            ) : (
              <label htmlFor={fileId} className="cursor-pointer text-muted">
                <span aria-hidden="true">↑ </span>Choose receipt or drop it here
              </label>
            )}
            <input id={fileId} type="file" accept={RECEIPT_TYPES.join(',')} className="sr-only" disabled={state.busy}
              onChange={(e) => {
                pick(e.target.files?.[0])
                e.target.value = ''
              }} />
          </div>
          <p className="mt-1 text-caption text-muted">JPG, PNG, WebP or PDF · up to 5 MB · visible only to you and AP Gift</p>
          {errors.file && <p role="alert" className="mt-1 text-caption text-danger">{errors.file}</p>}
        </div>
        <div className="flex justify-end border-t border-border pt-4">
          <Button type="submit" loading={state.busy}>Submit Payment Proof</Button>
        </div>
      </Card>
      <div className="flex flex-col gap-4">
        <Card>
          <h3 className="text-xl">Receipt preview</h3>
          {preview ? (
            <img src={preview} alt="Selected receipt" className="mt-3 max-h-80 w-full rounded-input object-contain" />
          ) : (
            <p className="mt-3 rounded-input bg-cream p-4 text-small text-muted">
              {file ? `${file.name} (PDF, no preview)` : 'No receipt selected yet.'}
            </p>
          )}
        </Card>
        <Alert tone="info" title="Payment status">
          Payment Pending · AP Gift checks the submitted receipt. Submitting it does not mark the order as paid.
        </Alert>
      </div>
    </form>
  )
}

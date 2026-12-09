import { useId } from 'react'
import { Alert, Spinner } from '../../../components/ui'
import { cn } from '../../../utils/cn.js'
import { formatMoney } from '../../../utils/format.js'

/**
 * C08 Payment Method Selection: Cash on Delivery and Bank Transfer cards (radio group).
 *
 * Props
 * - methods: list from GET /payment-methods ([{ code, name, description, note }]); only enabled methods arrive
 * - value / onChange(code): the selected method code
 * - amountPayable: confirmed total (decimal string) for a standard order; omit for custom orders
 * - customOrder: true for custom requests: shows "Final quotation pending" and that no payment is due yet
 * - error: validation message (for example "Choose a payment method.")
 */
export default function PaymentMethodSelector({ methods, loading = false, loadError, value, onChange, amountPayable, customOrder = false, error }) {
  const name = useId()
  const errorId = `${name}-error`

  if (loading && !methods) return <div className="flex justify-center py-8"><Spinner label="Loading payment methods" /></div>
  if (loadError && !methods) return <Alert tone="error">{loadError.message ?? 'Payment methods could not be loaded.'}</Alert>
  if (methods && methods.length === 0) {
    return <Alert tone="warning">No payment method is available right now. Please contact AP Gift.</Alert>
  }

  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="text-2xl">{customOrder ? 'Choose a payment preference.' : 'How would you like to pay?'}</legend>
      <p className="mt-1 text-small text-muted">
        {customOrder
          ? 'No payment is due until you accept the owner’s final quotation.'
          : `Choose one of the ${methods?.length === 1 ? 'available payment methods' : 'two available payment methods'}.`}
      </p>
      <div className="mt-4 flex flex-col gap-4">
        {(methods ?? []).map((m) => {
          const selected = value === m.code
          return (
            <label
              key={m.code}
              className={cn(
                'flex cursor-pointer flex-col gap-2 rounded-card border bg-surface p-5 transition-colors',
                selected ? 'border-rose ring-1 ring-rose' : 'border-border hover:border-rose/50',
                error && !value && 'border-danger',
              )}
            >
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name={name}
                  value={m.code}
                  checked={selected}
                  onChange={() => onChange(m.code)}
                  className="h-4 w-4 accent-rose"
                />
                <span className="text-xl text-ink">{m.name}</span>
              </span>
              <span className="pl-7 text-small text-muted">{m.description}</span>
              {m.code === 'COD' && (
                <span className="flex justify-between gap-3 pl-7 text-small">
                  <span className="text-muted">{customOrder ? 'Amount' : 'Amount payable'}</span>
                  <span className="font-semibold text-ink">
                    {customOrder || amountPayable == null ? 'Final quotation pending' : formatMoney(amountPayable)}
                  </span>
                </span>
              )}
              {m.code === 'BANK_TRANSFER' && (
                <span className="pl-7 text-caption text-muted">
                  {customOrder ? 'No payment is requested before you accept the final quotation.' : m.note}
                </span>
              )}
            </label>
          )
        })}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-caption text-danger">
          {error}
        </p>
      )}
    </fieldset>
  )
}

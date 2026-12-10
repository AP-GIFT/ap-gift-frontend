import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Card } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import { requestStripeCheckout } from '../api/paymentApi.js'

export default function StripePaymentCard({ reference, payment, returnState, onChanged }) {
  const requesting = useRef(false)
  const returned = returnState === 'returned'
  const paid = payment?.status === 'PAID'
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  // Reconcile a return in case the webhook is still on its way. A return URL by itself proves nothing.
  useEffect(() => {
    if (!returned || paid) return
    let active = true
    requestStripeCheckout(reference, false).then(
      ({ state }) => {
        if (!active) return
        setResult(state)
        if (state === 'PAID') onChanged?.()
      },
      (failure) => { if (active) setError(failure.message) },
    )
    return () => { active = false }
  }, [reference, returned, paid, onChanged])

  async function pay() {
    if (requesting.current) return
    requesting.current = true
    setBusy(true)
    setError(null)
    try {
      const reply = await requestStripeCheckout(reference)
      if (reply.state === 'REDIRECT' && reply.url) {
        window.location.assign(reply.url)
        return
      }
      setResult(reply.state)
      if (reply.state === 'PAID') onChanged?.()
    } catch (failure) {
      setError(failure.message)
    } finally {
      requesting.current = false
      setBusy(false)
    }
  }

  if (paid || result === 'PAID' && !onChanged) {
    return <Alert tone="success" title="Test card payment confirmed">AP Gift verified your payment through Stripe.</Alert>
  }

  const closed = result === 'CLOSED' || payment?.status === 'CANCELLED'
  const unavailable = result === 'UNAVAILABLE'
  const amount = payment?.outstanding ?? payment?.amountDue
  return (
    <Card className="gap-3 border-rose/25 bg-cream">
      <div>
        <h2 className="text-2xl">Card payment</h2>
        <p className="mt-1 text-small text-muted">Use a test card on Stripe Checkout.</p>
      </div>
      {closed ? <Alert tone="info">Card payment has closed for this order. Contact AP Gift if you need help.</Alert>
        : unavailable ? (
          <>
            <Alert tone="warning">Card payment is temporarily unavailable.</Alert>
            {error && <Alert tone="error">{error}</Alert>}
            <Button className="w-full" loading={busy} onClick={pay}>Retry card payment</Button>
          </>
        )
          : (
            <>
              {amount != null && (
                <div className="flex items-center justify-between gap-3 rounded-input bg-rose-pale px-3 py-2 text-small">
                  <span className="text-muted">Amount due</span><strong>{formatMoney(amount)}</strong>
                </div>
              )}
              {(result === 'PENDING' || result === 'PAID' || returned && result == null && !error) && (
                <Alert tone="info">Stripe is checking the payment. If it is still due, you can safely continue from this order.</Alert>
              )}
              {result === 'EXPIRED' && <Alert tone="info">The previous Stripe session expired. Continue to open a new session.</Alert>}
              {returnState === 'cancelled' && !result && !error && (
                <Alert tone="info">You returned from Stripe. You can resume payment below.</Alert>
              )}
              {error && <Alert tone="error">{error}</Alert>}
              <Button className="w-full" loading={busy} onClick={pay}>
                {returned || returnState === 'cancelled' ? 'Continue on Stripe' : 'Pay with test card'}
              </Button>
            </>
          )}
    </Card>
  )
}

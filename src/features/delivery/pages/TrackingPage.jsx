import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Alert, Button, Card, StatusBadge, TextField } from '../../../components/ui'
import { PATHS } from '../../../constants/routes.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { formatDate } from '../../../utils/format.js'
import { isSriLankanPhone } from '../../../utils/phone.js'
import { confirmTrackingCode, fetchTracking, startTrackingLookup } from '../api/deliveryOpsApi.js'
import { CUSTOM_STEPS, ORDER_STEPS, PAYMENT_STATUS_LABEL, deliveryStatus } from '../utils/deliveryStatus.js'

const AUTO_REFRESH_MS = 20000

const message = (error) =>
  error?.retryAfter ? `${error.message} (try again in about ${Math.ceil(error.retryAfter / 60)} min)` : error?.message

function Crumb({ step }) {
  return (
    <>
      <p className="text-caption text-muted">Home / Order Tracking{step ? ` / ${step}` : ''}</p>
      <p className="mt-4 text-caption font-semibold uppercase tracking-wide text-rose">
        Order tracking{step ? ` / ${step}` : ''}
      </p>
    </>
  )
}

/**
 * C11 Order Tracking: lookup (reference + phone), phone verification (six-digit code sent to the phone number on the
 * order) and the tracking result. Signed-in customers can open their own orders without a code.
 */
export default function TrackingPage() {
  const params = useParams()
  const { user } = useAuth()
  const [step, setStep] = useState('lookup')
  const [form, setForm] = useState({ reference: params.reference ?? '', phone: '' })
  const [lookup, setLookup] = useState(null)
  const [code, setCode] = useState('')
  const [result, setResult] = useState(null)
  const [trackingAccess, setTrackingAccess] = useState(null)
  const [state, setState] = useState({ busy: false, error: null })
  const [lookupErrors, setLookupErrors] = useState({})

  async function run(fn) {
    setState({ busy: true, error: null })
    try {
      await fn()
      setState({ busy: false, error: null })
    } catch (error) {
      setState({ busy: false, error })
    }
  }

  const submitLookup = (event) => {
    event.preventDefault()
    const errors = {}
    if (!isSriLankanPhone(form.phone)) errors.phone = 'Use 07XXXXXXXX or +947XXXXXXXX.'
    setLookupErrors(errors)
    if (Object.keys(errors).length) return
    run(async () => {
      setLookup(await startTrackingLookup(form.reference.trim(), form.phone.trim()))
      setCode('')
      setStep('verify')
    })
  }

  const submitCode = (event) => {
    event.preventDefault()
    run(async () => {
      const access = await confirmTrackingCode(lookup.verificationId, code)
      setTrackingAccess(access)
      setResult(await fetchTracking(access.orderReference, access.trackingToken))
      setStep('result')
    })
  }

  // A signed-in customer opening /tracking/:reference for their own order sees it without a code.
  useEffect(() => {
    if (!user || !params.reference) return
    let active = true
    fetchTracking(params.reference).then((view) => {
      if (active) {
        setTrackingAccess({ orderReference: params.reference })
        setResult(view)
        setStep('result')
      }
    }, () => {})
    return () => {
      active = false
    }
  }, [user, params.reference])

  const openAsSignedIn = () =>
    run(async () => {
      const orderReference = form.reference.trim()
      setTrackingAccess({ orderReference })
      setResult(await fetchTracking(orderReference))
      setStep('result')
    })

  useEffect(() => {
    if (step !== 'result' || !trackingAccess) return undefined
    let active = true
    const refresh = () => {
      fetchTracking(trackingAccess.orderReference, trackingAccess.trackingToken).then(
        (view) => active && setResult(view),
        () => {},
      )
    }
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh()
    }, AUTO_REFRESH_MS)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [step, trackingAccess])

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      {step === 'lookup' && (
        <>
          <Crumb />
          <h1 className="mt-2 text-4xl md:text-5xl">Track your order.</h1>
          <p className="mt-2 text-small text-muted">Enter your order reference and the phone number used for the order.</p>
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Card>
              <form className="flex flex-col gap-4" onSubmit={submitLookup} noValidate>
                <h2 className="text-2xl">Find your order</h2>
                <TextField label="Order reference" required placeholder="APG-2026-00125" value={form.reference}
                  onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))} autoComplete="off" />
                <TextField label="Phone number" required type="tel" placeholder="077 123 4567" hint="Use 07XXXXXXXX or +947XXXXXXXX." value={form.phone} error={lookupErrors.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} autoComplete="tel" />
                {state.error && <Alert tone="error">{message(state.error)}</Alert>}
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" loading={state.busy} disabled={!form.reference.trim() || !form.phone.trim()}>
                    Send Verification Code
                  </Button>
                  {user && form.reference.trim() && (
                    <Button variant="secondary" onClick={openAsSignedIn} disabled={state.busy}>Open as signed-in customer</Button>
                  )}
                </div>
              </form>
            </Card>
            <PrivacyNote />
          </div>
        </>
      )}

      {step === 'verify' && lookup && (
        <>
          <Crumb step="Verification" />
          <h1 className="mt-2 text-4xl md:text-5xl">Verify your phone number.</h1>
          <p className="mt-2 text-small text-muted">{lookup.message}</p>
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Card>
              <form className="flex flex-col gap-4" onSubmit={submitCode} noValidate>
                <h2 className="text-2xl">Verification code</h2>
                {lookup.deliveryChannel === 'DEV_LOG' && (
                  <Alert tone="warning">Development mode: no SMS is sent. The code is written to the server log.</Alert>
                )}
                <TextField label="Six-digit code" required inputMode="numeric" autoComplete="one-time-code"
                  maxLength={lookup.codeLength} value={code} className="max-w-xs"
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
                <p className="text-caption text-muted">The code expires at {formatDate(lookup.expiresAt, { timeStyle: 'short' })}.</p>
                {state.error && <Alert tone="error">{message(state.error)}</Alert>}
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" loading={state.busy} disabled={code.length !== lookup.codeLength}>Verify and View Order</Button>
                  <Button variant="ghost" onClick={submitLookup} disabled={state.busy}>Resend Code</Button>
                  <Button variant="ghost" onClick={() => setStep('lookup')}>Edit Lookup Details</Button>
                </div>
              </form>
            </Card>
            <PrivacyNote />
          </div>
        </>
      )}

      {step === 'result' && result && <TrackingResult view={result} onDone={() => { setResult(null); setTrackingAccess(null); setStep('lookup') }} />}
    </div>
  )
}

function PrivacyNote() {
  return (
    <div className="rounded-card bg-[#F3E9D8] p-6">
      <h2 className="text-2xl">Your order details stay private</h2>
      <p className="mt-2 text-small text-muted">
        We send a code to the phone number on the order. You see progress for that order only, and never the delivery
        address or payment amounts.
      </p>
    </div>
  )
}

function TrackingResult({ view, onDone }) {
  const steps = view.orderType === 'CUSTOM' ? CUSTOM_STEPS : ORDER_STEPS
  const reachedAt = new Map(view.timeline.filter((t) => t.kind === 'ORDER').map((t) => [t.status, t]))
  const closed = ['CANCELLED', 'DECLINED'].includes(view.orderStatus)
  const currentIndex = steps.findIndex((s) => s.status === view.orderStatus)
  const ds = deliveryStatus(view.deliveryStatus)
  const headline = closed ? `This order was ${view.orderStatusLabel.toLowerCase()}.`
    : view.orderStatus === 'COMPLETED' ? 'Your gifts were delivered.'
      : view.orderStatus === 'DISPATCHED' ? 'Your gifts are on the way.' : 'We are preparing your gifts.'
  return (
    <>
      <Crumb step="Result" />
      <h1 className="mt-2 text-4xl md:text-5xl">{headline}</h1>
      <p className="mt-2 text-small text-muted">
        Verified lookup · Customer view{view.accessExpiresAt ? ` · access ends at ${formatDate(view.accessExpiresAt, { timeStyle: 'short' })}` : ''}
      </p>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="text-2xl">{view.orderReference}</h2>
            <dl className="mt-3 grid grid-cols-2 gap-y-3 text-small">
              <dt className="text-muted">Order date</dt><dd className="text-right">{formatDate(view.orderDate, { dateStyle: 'long' })}</dd>
              <dd className="col-span-2">{view.items.map((i) => `${i.title} × ${i.quantity}`).join(' / ')}</dd>
              <dt className="text-muted">Order status</dt><dd className="text-right">{view.orderStatusLabel}</dd>
              <dt className="text-muted">Payment status</dt>
              <dd className="text-right">{PAYMENT_STATUS_LABEL[view.paymentStatus] ?? view.paymentStatus}{view.paymentMethod === 'COD' ? ' · Cash on Delivery' : ''}</dd>
              {view.deliveryStatus && (<><dt className="text-muted">Delivery status</dt><dd className="text-right"><StatusBadge tone={ds.tone}>{ds.label}</StatusBadge></dd></>)}
              <dt className="text-muted">{view.scheduledDeliveryDate ? 'Scheduled delivery' : 'Requested delivery'}</dt>
              <dd className="text-right">{formatDate(view.scheduledDeliveryDate ?? view.requestedDeliveryDate, { dateStyle: 'long' }) || 'To be confirmed'}</dd>
              {view.deliveryArea && (<><dt className="text-muted">Delivery area</dt><dd className="text-right">{view.deliveryArea}</dd></>)}
            </dl>
          </Card>
          <Card>
            <h2 className="text-2xl">Order progress</h2>
            <ol className="mt-4 flex flex-col gap-4">
              {steps.map((s, i) => {
                const done = !closed && currentIndex >= i
                const current = !closed && currentIndex === i
                const at = reachedAt.get(s.status)
                return (
                  <li key={s.status} className="flex gap-3">
                    <span aria-hidden className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-caption ${current ? 'bg-rose text-white' : done ? 'bg-rose-pale text-rose' : 'border border-border'}`}>
                      {done && !current ? '✓' : current ? '●' : ''}
                    </span>
                    <div>
                      <p className={`font-medium ${current ? 'text-rose' : ''}`}>{s.label}{current && <span className="sr-only"> (current stage)</span>}</p>
                      <p className="text-caption text-muted">
                        {at ? `${at.message ?? s.hint} · ${formatDate(at.at, { dateStyle: 'medium', timeStyle: 'short' })}` : done ? s.hint : 'Not yet recorded.'}
                      </p>
                    </div>
                  </li>
                )
              })}
              {closed && <li><Alert tone="warning">{view.orderStatusLabel}. Contact AP Gift if you have questions.</Alert></li>}
            </ol>
          </Card>
        </div>
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="text-2xl">Courier information</h2>
            {view.courier ? (
              <dl className="mt-3 grid grid-cols-2 gap-y-3 text-small">
                <dt className="text-muted">Courier</dt><dd className="text-right">{view.courier.name}</dd>
                <dt className="text-muted">Courier reference</dt>
                <dd className="text-right">
                  {view.courier.trackingUrl
                    ? <a className="text-rose underline" href={view.courier.trackingUrl} target="_blank" rel="noopener noreferrer">{view.courier.trackingReference}</a>
                    : view.courier.trackingReference ?? '—'}
                </dd>
                <dt className="text-muted">Handover date</dt><dd className="text-right">{formatDate(view.courier.handedOverAt, { dateStyle: 'long' })}</dd>
              </dl>
            ) : <p className="mt-2 text-small text-muted">Courier details appear once the parcel is handed to the courier.</p>}
            {view.latestUpdate && <p className="mt-3 text-small text-muted">Latest update: {view.latestUpdate}</p>}
            <p className="mt-3 text-caption text-muted">
              Delivery updates are recorded by AP Gift and may depend on information received from the courier. There is no live GPS tracking.
            </p>
          </Card>
          {view.timeline.some((t) => t.kind === 'DELIVERY') && (
            <Card>
              <h2 className="text-2xl">Delivery updates</h2>
              <ul className="mt-3 flex flex-col gap-3 text-small">
                {view.timeline.filter((t) => t.kind === 'DELIVERY').slice().reverse().map((t) => (
                  <li key={`${t.at}-${t.label}`}>
                    <p className="font-medium">{t.label}</p>
                    <p className="text-caption text-muted">{t.message} · {formatDate(t.at, { dateStyle: 'medium', timeStyle: 'short' })}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <div className="rounded-card bg-[#F3E9D8] p-6">
            <h2 className="text-2xl">Need help with this gift?</h2>
            <p className="mt-2 text-small text-muted">Share your reference with AP Gift so we can help.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link to={PATHS.CONTACT}><Button variant="secondary">Contact Support</Button></Link>
              <Button variant="ghost" onClick={onDone}>Track another order</Button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

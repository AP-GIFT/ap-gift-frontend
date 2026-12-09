import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Alert, Button, Card, Spinner } from '../../../components/ui'
import { PATHS } from '../../../constants/routes.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { confirmVerificationCode, fetchVerificationStatus, sendVerificationCode } from '../api/accountApi.js'
import DevDeliveryNotice from '../components/DevDeliveryNotice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { errorMessage } from '../utils/errors.js'
import { safeReturnPath } from '../utils/navigation.js'

const LENGTH = 6

function useSecondsUntil(isoTime) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!isoTime) return undefined
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [isoTime])
  return isoTime ? Math.max(0, Math.ceil((new Date(isoTime).getTime() - now) / 1000)) : 0
}

/** C14 Phone Verification: six-digit code with expiry, attempts and resend cool-down. */
export default function VerifyPhonePage() {
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const next = safeReturnPath(location.state?.from, PATHS.ACCOUNT)
  const [info, setInfo] = useState(null)
  const [digits, setDigits] = useState(Array(LENGTH).fill(''))
  const [state, setState] = useState({ loading: true, sending: false, verifying: false, error: null, sent: false })
  const inputs = useRef([])
  const resendIn = useSecondsUntil(info?.resendAvailableAt)
  const expiresIn = useSecondsUntil(info?.expiresAt)

  useEffect(() => {
    fetchVerificationStatus()
      .then((data) => {
        setInfo(data)
        setState((s) => ({ ...s, loading: false }))
      })
      .catch((error) => setState((s) => ({ ...s, loading: false, error })))
  }, [])

  async function send() {
    setState((s) => ({ ...s, sending: true, error: null }))
    try {
      const data = await sendVerificationCode()
      setInfo(data)
      setDigits(Array(LENGTH).fill(''))
      setState((s) => ({ ...s, sending: false, sent: true }))
      inputs.current[0]?.focus()
    } catch (error) {
      setState((s) => ({ ...s, sending: false, error }))
    }
  }

  async function verify(event) {
    event.preventDefault()
    const code = digits.join('')
    if (code.length !== LENGTH) {
      setState((s) => ({ ...s, error: { message: 'Enter all six digits.' } }))
      return
    }
    setState((s) => ({ ...s, verifying: true, error: null }))
    try {
      const updated = await confirmVerificationCode(code)
      updateUser(updated)
      navigate(next, { replace: true, state: { phoneVerified: true } })
    } catch (error) {
      setDigits(Array(LENGTH).fill(''))
      setState((s) => ({ ...s, verifying: false, error }))
      fetchVerificationStatus().then(setInfo).catch(() => {})
    }
  }

  function onDigit(index, value) {
    const clean = value.replace(/\D/g, '')
    if (clean.length > 1) {
      const filled = clean.slice(0, LENGTH).split('')
      setDigits(Array.from({ length: LENGTH }, (_, i) => filled[i] ?? ''))
      inputs.current[Math.min(filled.length, LENGTH - 1)]?.focus()
      return
    }
    setDigits((d) => d.map((x, i) => (i === index ? clean : x)))
    if (clean && index < LENGTH - 1) inputs.current[index + 1]?.focus()
  }

  if (user.phoneVerified) {
    return (
      <Card className="mx-auto max-w-xl">
        <h1 className="text-3xl">Phone number verified</h1>
        <Alert tone="success" className="mt-4">Your number {info?.maskedPhone ?? ''} is verified.</Alert>
        <Link to={next} className="mt-6 inline-block text-label text-rose underline">
          Continue
        </Link>
      </Card>
    )
  }

  const activeCode = Boolean(info?.expiresAt) && expiresIn > 0
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Phone Verification' }]}
        eyebrow="Phone verification"
        title="Verify your phone number."
        intro={info ? `Enter the six-digit code for ${info.maskedPhone}.` : 'Enter the six-digit code we send to your phone.'}
      />
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="flex flex-col gap-5">
          <h2 className="text-2xl">Verification code</h2>
          {location.state?.justRegistered && !state.sent && (
            <Alert tone="success" title="Account created">Verify your phone number to finish.</Alert>
          )}
          {state.loading ? (
            <Spinner label="Loading" />
          ) : (
            <>
              <DevDeliveryNotice channel={info?.deliveryChannel} what="code" />
              {state.error && <Alert tone="error">{errorMessage(state.error)}</Alert>}
              {activeCode ? (
                <form onSubmit={verify} className="flex flex-col gap-5">
                  <div className="flex gap-2 sm:gap-3" role="group" aria-label="Six-digit code">
                    {digits.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => (inputs.current[i] = el)}
                        value={digit}
                        onChange={(e) => onDigit(i, e.target.value)}
                        onKeyDown={(e) => e.key === 'Backspace' && !digit && i > 0 && inputs.current[i - 1]?.focus()}
                        inputMode="numeric"
                        autoComplete={i === 0 ? 'one-time-code' : 'off'}
                        aria-label={`Digit ${i + 1}`}
                        maxLength={LENGTH}
                        className="h-14 w-full min-w-0 rounded-input border border-border bg-cream text-center text-xl text-ink focus:border-rose focus:bg-rose-pale"
                      />
                    ))}
                  </div>
                  <p className="text-caption text-muted">
                    Code expires in {Math.floor(expiresIn / 60)}:{String(expiresIn % 60).padStart(2, '0')} ·{' '}
                    {info.attemptsRemaining} attempts left
                  </p>
                  <Button type="submit" loading={state.verifying} className="self-start">
                    Verify Phone Number
                  </Button>
                </form>
              ) : (
                <p className="text-small text-muted">
                  {info?.expiresAt === null && state.sent ? 'This code can no longer be used.' : 'Request a code to continue.'}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-6">
                <Button
                  variant={activeCode ? 'ghost' : 'primary'}
                  onClick={send}
                  loading={state.sending}
                  disabled={resendIn > 0 || info?.deliveryChannel === 'NONE'}
                  className={activeCode ? 'text-rose' : ''}
                >
                  {resendIn > 0 ? `Resend code in ${resendIn}s` : activeCode ? 'Resend Code' : 'Send Code'}
                </Button>
                <Link to={PATHS.ACCOUNT_PROFILE} className="text-label text-rose hover:underline">
                  Change Phone Number
                </Link>
              </div>
            </>
          )}
        </Card>
        <div className="self-start rounded-card bg-warning-pale/60 p-6">
          <h2 className="text-2xl">Keep your orders private</h2>
          <p className="mt-3 text-small text-muted">
            We verify that you have access to the registered number before showing order details.
          </p>
        </div>
      </div>
    </>
  )
}

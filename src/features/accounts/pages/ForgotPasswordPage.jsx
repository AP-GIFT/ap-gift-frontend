import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Alert, Button, Card, TextField } from '../../../components/ui'
import { PATHS } from '../../../constants/routes.js'
import { isSriLankanPhone, isValidEmail } from '../../../utils/phone.js'
import { fetchCapabilities, requestPasswordReset } from '../api/authApi.js'
import DevDeliveryNotice from '../components/DevDeliveryNotice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { errorMessage } from '../utils/errors.js'

/** C15 Password Recovery and "Recovery Instructions Sent". Also used by the owner (A01). */
export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('')
  const [channel, setChannel] = useState(null)
  const [state, setState] = useState({ loading: false, error: null, sent: false, fieldError: null })

  useEffect(() => {
    fetchCapabilities()
      .then((c) => setChannel(c.passwordResetChannel))
      .catch(() => setChannel(null))
  }, [])

  async function submit(event) {
    event.preventDefault()
    const value = identifier.trim()
    if (!value) {
      setState((s) => ({ ...s, fieldError: 'Enter your email address or mobile number.' }))
      return
    }
    if (value.includes('@') ? !isValidEmail(value) : !isSriLankanPhone(value)) {
      setState((s) => ({ ...s, fieldError: 'Enter a valid email address or phone in 07XXXXXXXX or +947XXXXXXXX format.' }))
      return
    }
    setState({ loading: true, error: null, sent: false, fieldError: null })
    try {
      await requestPasswordReset(value)
      setState({ loading: false, error: null, sent: true, fieldError: null })
    } catch (error) {
      setState({ loading: false, error, sent: false, fieldError: null })
    }
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Login', to: PATHS.LOGIN }, { label: 'Password Recovery' }]}
        eyebrow="Password recovery"
        title={state.sent ? 'Check your email.' : 'Forgot your password?'}
        intro={
          state.sent
            ? 'If an account matches, we have sent a reset link to its email address. The link works once, for 30 minutes.'
            : 'Enter the email address or mobile number of your account and we will email you a reset link.'
        }
      />
      <Card className="max-w-xl">
        <div className="flex flex-col gap-5">
          <DevDeliveryNotice channel={channel} what="reset link" />
          {state.error && <Alert tone="error">{errorMessage(state.error)}</Alert>}
          {state.sent ? (
            <Alert tone="success" title="Recovery instructions sent">
              Did not get it? Check your spam folder or try again in a few minutes.
            </Alert>
          ) : (
            <form onSubmit={submit} noValidate className="flex flex-col gap-5">
              <TextField
                label="Email address or registered mobile number"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                error={state.fieldError}
                required
              />
              <Button type="submit" loading={state.loading} disabled={channel === 'NONE'} className="self-start">
                Send Reset Link
              </Button>
            </form>
          )}
          <div className="flex gap-6">
            <Link to={PATHS.LOGIN} className="text-label text-rose hover:underline">
              Back to customer login
            </Link>
            <Link to={PATHS.OWNER_LOGIN} className="text-label text-muted hover:underline">
              Owner sign-in
            </Link>
          </div>
        </div>
      </Card>
    </>
  )
}

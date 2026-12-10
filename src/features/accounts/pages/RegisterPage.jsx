import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Alert, Button, Card, PasswordField, TextField } from '../../../components/ui'
import { PATHS } from '../../../constants/routes.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { isSriLankanPhone, isValidEmail, passwordProblem } from '../../../utils/phone.js'
import { authRegisterArt } from '../../../assets/illustrations/index.js'
import PageHeader from '../components/PageHeader.jsx'
import { errorMessage, fieldErrorMap } from '../utils/errors.js'
import { safeReturnPath } from '../utils/navigation.js'

/** C14 Customer Registration. Continues to phone verification. */
export default function RegisterPage() {
  const { status, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const next = safeReturnPath(location.state?.from, PATHS.ACCOUNT)
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [submit, setSubmit] = useState({ loading: false, error: null })

  if (status === 'authenticated' && !submit.loading) return <Navigate to={next} replace />

  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }))

  async function onSubmit(event) {
    event.preventDefault()
    const v = {}
    if (form.fullName.trim().length < 2) v.fullName = 'Enter your full name.'
    if (!isValidEmail(form.email)) v.email = 'Enter a valid email address.'
    if (!isSriLankanPhone(form.phone)) v.phone = 'Use 07XXXXXXXX or +947XXXXXXXX.'
    const problem = passwordProblem(form.password)
    if (problem) v.password = problem
    if (form.password !== form.confirm) v.confirm = 'The passwords do not match.'
    setErrors(v)
    if (Object.keys(v).length) return
    setSubmit({ loading: true, error: null })
    try {
      await register({ fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone, password: form.password })
      navigate(PATHS.VERIFY_PHONE, { replace: true, state: { from: next, justRegistered: true } })
    } catch (error) {
      const map = fieldErrorMap(error)
      if (error.code === 'EMAIL_ALREADY_REGISTERED') map.email = error.message
      if (error.code === 'PHONE_ALREADY_REGISTERED' || error.code === 'INVALID_PHONE') map.phone = error.message
      setErrors(map)
      setSubmit({ loading: false, error })
    }
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Create Account' }]}
        eyebrow="Customer registration"
        title="Create your account"
        intro="Save your details, follow your orders and approve personalized designs."
      />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="text-2xl">Your details</h2>
            {submit.error && <Alert tone="error" className="mt-4">{errorMessage(submit.error)}</Alert>}
            <form onSubmit={onSubmit} noValidate className="mt-5 grid gap-5 md:grid-cols-2">
              <TextField className="md:col-span-2" label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} required />
              <TextField label="Email address" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} required />
              <TextField
                label="Mobile number"
                type="tel"
                autoComplete="tel"
                placeholder="077 123 4567"
                hint="Use 07XXXXXXXX or +947XXXXXXXX. We verify this number to keep your orders private."
                value={form.phone}
                onChange={set('phone')}
                error={errors.phone}
                required
              />
              <PasswordField label="Password" autoComplete="new-password" hint="At least 8 characters with a letter and a digit." value={form.password} onChange={set('password')} error={errors.password} required />
              <PasswordField label="Confirm password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} required />
              <div className="flex flex-wrap items-center gap-4 md:col-span-2">
                <Button type="submit" loading={submit.loading}>
                  Create Account
                </Button>
                <Link to={PATHS.LOGIN} className="text-label text-rose hover:underline">
                  I already have an account
                </Link>
              </div>
            </form>
          </Card>
          <div className="rounded-card bg-warning-pale/60 p-6">
            <h2 className="text-2xl">Why we ask for your phone</h2>
            <p className="mt-3 text-small text-muted">
              Order tracking needs your order reference and your verified registered phone number, so only you can see
              your order details.
            </p>
          </div>
        </div>
        {/* The picture takes the height of the form column, so it never makes the page longer. */}
        <div aria-hidden="true" className="relative hidden overflow-hidden rounded-card bg-rose-pale lg:block">
          <img src={authRegisterArt} alt="" className="absolute inset-0 size-full object-cover object-bottom" />
          <p className="relative p-6 font-display text-3xl text-ink">Join us for little joys, made personal.</p>
        </div>
      </div>
    </>
  )
}

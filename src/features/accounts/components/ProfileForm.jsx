import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, Button, PasswordField, StatusBadge, TextField } from '../../../components/ui'
import { ROLES } from '../../../constants/roles.js'
import { PATHS } from '../../../constants/routes.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { formatPhone, isSriLankanPhone, normalizePhone } from '../../../utils/phone.js'
import { updateProfile } from '../api/accountApi.js'
import { errorMessage, fieldErrorMap } from '../utils/errors.js'

/** Personal information (C16) and owner account settings (A14). */
export default function ProfileForm() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({
    fullName: user.fullName,
    email: user.email,
    phone: formatPhone(user.phone),
    currentPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ saving: false, error: null, saved: false })

  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }))
  const emailChanged = form.email.trim().toLowerCase() !== user.email
  const phoneChanged = normalizePhone(form.phone) !== null && normalizePhone(form.phone) !== user.phone
  const needsPassword = emailChanged || phoneChanged

  async function submit(event) {
    event.preventDefault()
    const next = {}
    if (form.fullName.trim().length < 2) next.fullName = 'Enter your full name.'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address.'
    if (!isSriLankanPhone(form.phone)) next.phone = 'Enter a Sri Lankan mobile number, for example 077 123 4567.'
    if (needsPassword && !form.currentPassword) next.currentPassword = 'Enter your current password to confirm.'
    setErrors(next)
    if (Object.keys(next).length) return
    setStatus({ saving: true, error: null, saved: false })
    try {
      const body = { fullName: form.fullName.trim() }
      if (emailChanged) body.email = form.email.trim()
      if (phoneChanged) body.phone = form.phone
      if (needsPassword) body.currentPassword = form.currentPassword
      const updated = await updateProfile(body)
      updateUser(updated)
      setForm({ fullName: updated.fullName, email: updated.email, phone: formatPhone(updated.phone), currentPassword: '' })
      setStatus({ saving: false, error: null, saved: true })
    } catch (error) {
      setErrors(fieldErrorMap(error))
      setStatus({ saving: false, error, saved: false })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-5">
      {status.saved && <Alert tone="success" title="Profile updated" />}
      {status.error && <Alert tone="error">{errorMessage(status.error)}</Alert>}
      <TextField label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} required />
      <TextField label="Email address" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} required />
      <div className="flex flex-col gap-2">
        <TextField label="Mobile number" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} required />
        <div className="flex items-center gap-3">
          {user.phoneVerified ? (
            <StatusBadge tone="success">Verified</StatusBadge>
          ) : (
            <>
              <StatusBadge tone="warning">Not verified</StatusBadge>
              {user.role === ROLES.CUSTOMER && (
                <Link to={PATHS.VERIFY_PHONE} className="text-label text-rose underline">
                  Verify phone number
                </Link>
              )}
            </>
          )}
        </div>
        {phoneChanged && <p className="text-caption text-muted">A new number must be verified again.</p>}
      </div>
      {needsPassword && (
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={set('currentPassword')}
          error={errors.currentPassword}
          required
        />
      )}
      <div>
        <Button type="submit" loading={status.saving}>
          Save Changes
        </Button>
      </div>
    </form>
  )
}

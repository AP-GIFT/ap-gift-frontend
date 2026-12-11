import { useState } from 'react'
import { Alert, Button, SelectField, TextArea, TextField } from '../../../components/ui'
import { isSriLankanPhone } from '../../../utils/phone.js'
import { SRI_LANKA_DISTRICTS } from '../constants/districts.js'
import { errorMessage, fieldErrorMap } from '../utils/errors.js'

const QUICK_LABELS = ['Home', 'Work', 'Family', 'Gift Recipient']

const EMPTY = {
  label: 'Home',
  recipientName: '',
  recipientPhone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  district: '',
  postalCode: '',
  deliveryNotes: '',
  makeDefault: false,
}

function validate(form) {
  const errors = {}
  if (!form.label.trim()) errors.label = 'Give the address a short name, such as Home.'
  if (form.recipientName.trim().length < 2) errors.recipientName = 'Enter the recipient name.'
  if (!isSriLankanPhone(form.recipientPhone)) errors.recipientPhone = 'Use 07XXXXXXXX or +947XXXXXXXX.'
  if (!form.addressLine1.trim()) errors.addressLine1 = 'Enter the street address.'
  if (!form.city.trim()) errors.city = 'Enter the city or town.'
  if (!form.district) errors.district = 'Select the district.'
  if (form.postalCode.trim() && !/^\d{5}$/.test(form.postalCode.trim())) errors.postalCode = 'Use a 5-digit postal code.'
  return errors
}

/** Add or edit a saved address. `onSave(body)` must return a promise. */
export default function AddressForm({ initial, onSave, onCancel, canChooseDefault = true }) {
  const [form, setForm] = useState(() => ({ ...EMPTY, ...stripNulls(initial) }))
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ saving: false, error: null })
  const set = (field) => (event) =>
    setForm((f) => ({ ...f, [field]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }))

  async function submit(event) {
    event.preventDefault()
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setStatus({ saving: true, error: null })
    try {
      await onSave({
        label: form.label.trim(),
        recipientName: form.recipientName.trim(),
        recipientPhone: form.recipientPhone.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim() || null,
        city: form.city.trim(),
        district: form.district,
        postalCode: form.postalCode.trim() || null,
        deliveryNotes: form.deliveryNotes.trim() || null,
        makeDefault: form.makeDefault,
      })
    } catch (error) {
      const map = fieldErrorMap(error)
      if (error.code === 'INVALID_PHONE') map.recipientPhone = error.message
      setErrors(map)
      setStatus({ saving: false, error })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 md:grid-cols-2">
      {status.error && <Alert tone="error" className="md:col-span-2">{errorMessage(status.error)}</Alert>}
      <div className="flex flex-col gap-2">
        <TextField label="Address name" value={form.label} onChange={set('label')} error={errors.label} required maxLength={40} />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick address names">
          {QUICK_LABELS.map((preset) => {
            const active = form.label.trim().toLowerCase() === preset.toLowerCase()
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setForm((f) => ({ ...f, label: preset }))
                  setErrors((e) => (e.label ? { ...e, label: undefined } : e))
                }}
                className={
                  active
                    ? 'rounded-full border border-rose bg-rose-pale px-2.5 py-0.5 text-caption font-medium text-rose'
                    : 'rounded-full border border-border bg-surface px-2.5 py-0.5 text-caption text-muted hover:border-rose/40 hover:text-ink'
                }
              >
                {preset}
              </button>
            )
          })}
        </div>
      </div>
      <TextField label="Recipient name" autoComplete="name" value={form.recipientName} onChange={set('recipientName')} error={errors.recipientName} required />
      <TextField label="Recipient phone" type="tel" autoComplete="tel" placeholder="077 123 4567" hint="Use 07XXXXXXXX or +947XXXXXXXX." value={form.recipientPhone} onChange={set('recipientPhone')} error={errors.recipientPhone} required />
      <TextField label="Address line 1" autoComplete="address-line1" value={form.addressLine1} onChange={set('addressLine1')} error={errors.addressLine1} required />
      <TextField label="Address line 2" autoComplete="address-line2" value={form.addressLine2} onChange={set('addressLine2')} error={errors.addressLine2} />
      <TextField label="City / town" autoComplete="address-level2" value={form.city} onChange={set('city')} error={errors.city} required />
      <SelectField
        label="District"
        value={form.district}
        onChange={set('district')}
        error={errors.district}
        required
        options={[{ value: '', label: 'Select district' }, ...SRI_LANKA_DISTRICTS.map((d) => ({ value: d, label: d }))]}
      />
      <TextField label="Postal code" inputMode="numeric" autoComplete="postal-code" value={form.postalCode} onChange={set('postalCode')} error={errors.postalCode} />
      <TextArea className="md:col-span-2" label="Delivery notes" hint="Landmarks or directions for the rider (optional)" rows={3} maxLength={300} value={form.deliveryNotes} onChange={set('deliveryNotes')} error={errors.deliveryNotes} />
      {canChooseDefault && (
        <label className="flex items-center gap-2 text-small md:col-span-2">
          <input type="checkbox" checked={form.makeDefault} onChange={set('makeDefault')} className="h-4 w-4 accent-rose" />
          Use as my default delivery address
        </label>
      )}
      <div className="flex gap-3 md:col-span-2">
        <Button type="submit" loading={status.saving}>Save Address</Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={status.saving}>Cancel</Button>
      </div>
    </form>
  )
}

function stripNulls(value) {
  if (!value) return {}
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== null && v !== undefined))
}

import { useEffect, useState } from 'react'
import { Alert, Button, Card, Spinner, StatusBadge, TextArea, TextField } from '../../../components/ui'
import { formatDate } from '../../../utils/format.js'
import { fetchPaymentSettings, updatePaymentSettings } from '../api/paymentApi.js'

const BANK_FIELDS = ['bankName', 'branch', 'accountHolder', 'accountNumber']

/** A14 Payment Settings tab (Module 7): Cash on Delivery and Bank Transfer switches and the approved bank details. */
export default function PaymentSettingsPanel() {
  const [settings, setSettings] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetchPaymentSettings().then(setSettings, setLoadError)
  }, [])

  if (loadError && !settings) return <Alert tone="error">{loadError.message}</Alert>
  if (!settings) return <div className="flex justify-center py-16"><Spinner label="Loading payment settings" /></div>
  return (
    <div className="flex flex-col gap-4">
      {saved && <Alert tone="success">Payment settings saved.</Alert>}
      <PaymentSettingsForm
        key={settings.version}
        settings={settings}
        onEdit={() => setSaved(false)}
        onSaved={(updated) => {
          setSettings(updated)
          setSaved(true)
        }}
      />
    </div>
  )
}

function PaymentSettingsForm({ settings, onSaved, onEdit }) {
  const bank = settings.bankDetails ?? {}
  const [enabled, setEnabled] = useState(() => Object.fromEntries(settings.methods.map((m) => [m.code, m.enabled])))
  const [form, setForm] = useState({
    bankName: bank.bankName ?? '',
    branch: bank.branch ?? '',
    accountHolder: bank.accountHolder ?? '',
    accountNumber: bank.accountNumber ?? '',
    instructions: bank.instructions ?? '',
  })
  const [errors, setErrors] = useState({})
  const [state, setState] = useState({ saving: false, error: null, saved: false })
  const set = (key) => (e) => {
    onEdit()
    setForm((f) => ({ ...f, [key]: e.target.value }))
  }

  function validate() {
    const next = {}
    if (!enabled.COD && !enabled.BANK_TRANSFER) next.methods = 'Keep at least one payment method enabled.'
    if (enabled.BANK_TRANSFER) {
      for (const key of BANK_FIELDS) if (!form[key].trim()) next[key] = 'Required to offer Bank Transfer.'
    }
    if (form.accountNumber.trim() && !/^[0-9][0-9 -]{3,38}[0-9]$/.test(form.accountNumber.trim())) {
      next.accountNumber = 'Use digits, spaces or dashes (5 to 40 characters).'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function save(event) {
    event.preventDefault()
    setState({ saving: false, error: null, saved: false })
    if (!validate()) return
    setState({ saving: true, error: null, saved: false })
    try {
      const updated = await updatePaymentSettings({
        codEnabled: enabled.COD,
        bankTransferEnabled: enabled.BANK_TRANSFER,
        ...Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])),
        version: settings.version,
      })
      onSaved(updated)
    } catch (error) {
      setErrors(Object.fromEntries((error.fieldErrors ?? []).map((f) => [f.field, f.message])))
      setState({ saving: false, error, saved: false })
    }
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4">
      {settings.warnings.length > 0 && (
        <Alert tone="warning" title="Needs your attention">
          <ul className="list-disc pl-5">{settings.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </Alert>
      )}
      {state.error && !state.error.fieldErrors?.length && <Alert tone="error">{state.error.message}</Alert>}
      <Card>
        <p className="text-caption font-semibold uppercase tracking-wide text-rose">Checkout payment options</p>
        <h2 className="mt-1 text-2xl">Payment Settings</h2>
        <p className="mt-1 text-small text-muted">Manage the offline methods customers see at checkout.</p>
        <div className="mt-4 flex flex-col divide-y divide-border rounded-input border border-border">
          {settings.methods.map((m) => (
            <div key={m.code} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-ink">{m.name}</p>
                <p className="text-small text-muted">{m.description}</p>
              </div>
              {m.code === 'STRIPE' ? <StatusBadge tone="info">Sandbox enabled</StatusBadge> : <label className="flex items-center gap-2 text-small">
                <input
                  type="checkbox"
                  role="switch"
                  className="h-4 w-4 accent-rose"
                  checked={!!enabled[m.code]}
                  onChange={(e) => {
                    onEdit()
                    setEnabled((s) => ({ ...s, [m.code]: e.target.checked }))
                  }}
                />
                <StatusBadge tone={enabled[m.code] ? 'success' : 'neutral'}>{enabled[m.code] ? 'Enabled' : 'Disabled'}</StatusBadge>
              </label>}
            </div>
          ))}
        </div>
        {errors.methods && <p role="alert" className="mt-2 text-caption text-danger">{errors.methods}</p>}
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="text-2xl">Bank Transfer Instructions</h2>
        <p className="text-small text-muted">Shown to customers only for their own confirmed bank-transfer orders, never on public pages.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Bank name" maxLength={100} value={form.bankName} onChange={set('bankName')} error={errors.bankName}
            placeholder="[Approved bank]" required={enabled.BANK_TRANSFER} />
          <TextField label="Branch" maxLength={100} value={form.branch} onChange={set('branch')} error={errors.branch}
            placeholder="[Approved branch]" required={enabled.BANK_TRANSFER} />
          <TextField label="Account holder" maxLength={120} value={form.accountHolder} onChange={set('accountHolder')}
            error={errors.accountHolder} placeholder="[Approved account holder]" required={enabled.BANK_TRANSFER} />
          <TextField label="Account number" maxLength={40} inputMode="numeric" value={form.accountNumber}
            onChange={set('accountNumber')} error={errors.accountNumber} placeholder="[Approved account number]"
            required={enabled.BANK_TRANSFER} />
        </div>
        <TextArea label="Transfer instructions (optional)" maxLength={1000} rows={4} value={form.instructions}
          onChange={set('instructions')} error={errors.instructions}
          hint="For example: use the order reference as the payment reference." />
        <div className="rounded-card bg-gold-soft p-3 text-small">
          <p className="text-label text-ink">Manual verification required</p>
          <p className="text-muted">Uploading proof does not mark the order paid. Confirm the money in the bank account before verifying a receipt.</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-caption text-muted">
            {settings.updatedAt ? `Last saved ${formatDate(settings.updatedAt, { dateStyle: 'medium', timeStyle: 'short' })}` : ''}
          </p>
          <Button type="submit" loading={state.saving}>Save Payment Settings</Button>
        </div>
      </Card>
    </form>
  )
}

import { useEffect, useState } from 'react'
import { Alert, Button, Card, Dialog, SelectField, Spinner, StatusBadge, TextField } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import { addBlockedDate, deleteBlockedDate, fetchDeliverySettings, updateDeliverySettings } from '../api/deliveryApi.js'
import DeliveryCalendar from '../components/DeliveryCalendar.jsx'
import DeliveryDatePicker from '../components/DeliveryDatePicker.jsx'
import useDeliveryAvailability from '../hooks/useDeliveryAvailability.js'
import { addMonths, monthStart, shortDate } from '../utils/deliveryDates.js'
import AreaFormDialog from './AreaFormDialog.jsx'
import CouriersPanel from './CouriersPanel.jsx'

const ON_OFF_OPTIONS = [
  { value: 'true', label: 'Enabled' },
  { value: 'false', label: 'Disabled' },
]
const TYPE_OPTIONS = [
  { value: 'SHOP_CLOSURE', label: 'Shop closure' },
  { value: 'PUBLIC_HOLIDAY', label: 'Public holiday' },
]

/** A14 Delivery Settings tab (Module 8): scheduling rules, service areas and charges, blocked dates. */
export default function DeliverySettingsPanel() {
  const [settings, setSettings] = useState(null)
  const [error, setError] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    fetchDeliverySettings().then(setSettings, setError)
  }, [refreshKey])
  const reload = () => setRefreshKey((k) => k + 1)

  if (error && !settings) return <Alert tone="error">{error.message}</Alert>
  if (!settings) return <div className="flex justify-center py-16"><Spinner label="Loading delivery settings" /></div>

  return (
    <div className="flex flex-col gap-4">
      {settings.warnings.length > 0 && (
        <Alert tone="warning" title="Needs your attention">
          <ul className="list-disc pl-5">{settings.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </Alert>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_382px]">
        <div className="flex flex-col gap-4">
          <SchedulingRules settings={settings} onSaved={(updated) => { setSettings(updated); reload() }} />
          <ServiceAreas areas={settings.areas} onChanged={reload} />
          <CouriersPanel />
        </div>
        <BlockedDates blockedDates={settings.blockedDates} onChanged={reload} refreshKey={refreshKey} />
      </div>
    </div>
  )
}

function SchedulingRules({ settings, onSaved }) {
  const initial = () => ({
    minLeadWorkingDays: String(settings.minLeadWorkingDays),
    saturdayDeliveries: String(settings.saturdayDeliveries),
    sundayDeliveries: String(settings.sundayDeliveries),
    publicHolidayDeliveries: String(settings.publicHolidayDeliveries),
    bookingHorizonDays: String(settings.bookingHorizonDays),
    nearbyOnlyCategorySlugs: settings.nearbyOnlyCategorySlugs.join(', '),
  })
  const [form, setForm] = useState(initial)
  const [state, setState] = useState({ saving: false, error: null, saved: false })
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const fieldError = (name) => state.error?.fieldErrors?.find((f) => f.field.startsWith(name))?.message

  async function save(event) {
    event.preventDefault()
    setState({ saving: true, error: null, saved: false })
    try {
      const updated = await updateDeliverySettings({
        minLeadWorkingDays: Number(form.minLeadWorkingDays),
        saturdayDeliveries: form.saturdayDeliveries === 'true',
        sundayDeliveries: form.sundayDeliveries === 'true',
        publicHolidayDeliveries: form.publicHolidayDeliveries === 'true',
        bookingHorizonDays: Number(form.bookingHorizonDays),
        nearbyOnlyCategorySlugs: form.nearbyOnlyCategorySlugs.split(',').map((s) => s.trim()).filter(Boolean),
        version: settings.version,
      })
      onSaved(updated)
      setState({ saving: false, error: null, saved: true })
    } catch (error) {
      setState({ saving: false, error, saved: false })
    }
  }

  return (
    <Card>
      <form onSubmit={save} className="flex flex-col gap-4" noValidate>
        <p className="text-caption font-semibold uppercase tracking-wide text-rose">Checkout availability</p>
        <h2 className="text-2xl">Delivery Settings</h2>
        <p className="text-small text-muted">Set delivery availability without changing confirmed orders.</p>
        {state.error && !state.error.fieldErrors?.length && <Alert tone="error">{state.error.message}</Alert>}
        {state.saved && <Alert tone="success">Delivery settings saved.</Alert>}
        <TextField label="Minimum delivery lead time (working days)" type="number" min={1} max={30} required
          value={form.minLeadWorkingDays} onChange={set('minLeadWorkingDays')} error={fieldError('minLeadWorkingDays')}
          hint="Business rule: at least 3 working days. Longer product preparation times are added automatically." />
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField label="Saturday deliveries" value={form.saturdayDeliveries} onChange={set('saturdayDeliveries')} options={ON_OFF_OPTIONS} />
          <SelectField label="Sunday deliveries" value={form.sundayDeliveries} onChange={set('sundayDeliveries')} options={ON_OFF_OPTIONS} />
        </div>
        <div className="flex flex-col gap-1">
          <SelectField label="Public holiday deliveries" value={form.publicHolidayDeliveries} onChange={set('publicHolidayDeliveries')} options={ON_OFF_OPTIONS} />
          <p className="text-caption text-muted">Public holidays are the dates you add under Blocked Dates. Shop closures stay unavailable either way.</p>
        </div>
        <TextField label="Booking period (days ahead)" type="number" min={14} max={365} value={form.bookingHorizonDays}
          onChange={set('bookingHorizonDays')} error={fieldError('bookingHorizonDays')} hint="How far ahead customers can request a date." />
        <TextField label="Nearby-only categories" value={form.nearbyOnlyCategorySlugs} onChange={set('nearbyOnlyCategorySlugs')}
          error={fieldError('nearbyOnlyCategorySlugs')} hint="Category slugs, comma separated. Products in these categories (customized cakes) go only to areas approved for cakes." />
        <div className="flex flex-col gap-2 rounded-card bg-gold-soft p-3 text-small">
          <p className="text-label text-ink">Requested vs. confirmed</p>
          <p className="text-muted">Customers request a date for custom orders. It becomes confirmed only after owner approval.</p>
        </div>
        <div className="flex justify-end border-t border-border pt-4">
          <Button type="submit" loading={state.saving}>Save Delivery Settings</Button>
        </div>
      </form>
    </Card>
  )
}

function ServiceAreas({ areas, onChanged }) {
  const [editing, setEditing] = useState(null) // null = closed, {} = new, area = edit

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">Service areas and charges</h2>
        <Button variant="secondary" onClick={() => setEditing({})}>Add Delivery Area</Button>
      </div>
      <p className="mt-2 text-small text-muted">Only these owner-approved areas are offered at checkout, with the charge you enter. Areas are deactivated, never deleted.</p>
      {areas.length === 0 ? (
        <p className="mt-4 rounded-input bg-cream p-4 text-small text-muted">[Add approved towns or delivery areas] No delivery areas yet.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-small">
            <thead className="text-label text-muted">
              <tr className="border-b border-border">
                <th className="py-2 pr-3">Area</th>
                <th className="py-2 pr-3">Charge</th>
                <th className="py-2 pr-3">Customized cakes</th>
                <th className="py-2 pr-3">Extra days</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {areas.map((a) => (
                <tr key={a.id} className="border-b border-border last:border-0">
                  <td className="py-3 pr-3">
                    <p className="text-ink">{a.name}</p>
                    <p className="text-caption text-muted">{a.town ? `${a.town}, ${a.district}` : `All of ${a.district}`}</p>
                    {a.devFixture && <StatusBadge tone="warning" className="mt-1">Development fixture</StatusBadge>}
                  </td>
                  <td className="py-3 pr-3">{formatMoney(a.deliveryCharge)}</td>
                  <td className="py-3 pr-3">{a.cakeDeliveryAllowed ? 'Nearby · allowed' : 'Not allowed'}</td>
                  <td className="py-3 pr-3">{a.extraLeadWorkingDays}</td>
                  <td className="py-3 pr-3"><StatusBadge tone={a.active ? 'success' : 'neutral'}>{a.active ? 'Active' : 'Inactive'}</StatusBadge></td>
                  <td className="py-3 text-right"><Button size="sm" variant="ghost" onClick={() => setEditing(a)}>Edit</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <AreaFormDialog
          key={editing.id ?? 'new'}
          open
          area={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            onChanged()
          }}
        />
      )}
    </Card>
  )
}

function BlockedDates({ blockedDates, onChanged, refreshKey }) {
  const [month, setMonth] = useState(null)
  const { data } = useDeliveryAvailability(month, { refreshKey })
  const [form, setForm] = useState({ date: '', type: 'SHOP_CLOSURE', reason: '' })
  const [state, setState] = useState({ saving: false, error: null })
  const [removing, setRemoving] = useState(null)
  const [preview, setPreview] = useState(false)
  const [previewValue, setPreviewValue] = useState({})
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const fieldError = (name) => state.error?.fieldErrors?.find((f) => f.field === name)?.message
  const shownMonth = month ?? (data ? monthStart(data.today) : null)

  async function add(event) {
    event.preventDefault()
    setState({ saving: true, error: null })
    try {
      await addBlockedDate({ date: form.date, type: form.type, reason: form.reason.trim() })
      setForm({ date: '', type: form.type, reason: '' })
      setState({ saving: false, error: null })
      onChanged()
    } catch (error) {
      setState({ saving: false, error })
    }
  }

  async function remove(id) {
    setRemoving(id)
    try {
      await deleteBlockedDate(id)
      onChanged()
    } catch (error) {
      setState({ saving: false, error })
    } finally {
      setRemoving(null)
    }
  }

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-2xl">Blocked Dates</h2>
      <p className="text-caption text-muted">Enter official public holidays and shop closures. There is no automatic holiday feed.</p>
      {shownMonth && (
        <DeliveryCalendar
          month={shownMonth}
          days={data?.days ?? []}
          subtitle="Delivery availability with the minimum lead time"
          onMonthChange={(delta) => setMonth(addMonths(shownMonth, delta))}
          canGoBack={Boolean(data) && shownMonth > monthStart(data.today)}
          canGoForward={Boolean(data) && addMonths(shownMonth, 1) <= data.rules.lastBookableDate}
          className="p-4"
        />
      )}
      {blockedDates.length > 0 && (
        <ul className="flex flex-col gap-2">
          {blockedDates.map((b) => (
            <li key={b.id} className="flex items-start justify-between gap-2 rounded-input bg-rose-pale p-3">
              <div>
                <p className="text-label text-ink">{shortDate(b.date)} · {b.type === 'PUBLIC_HOLIDAY' ? 'Public holiday' : 'Blocked'}</p>
                <p className="text-small text-muted">{b.reason}</p>
                {b.devFixture && <StatusBadge tone="warning" className="mt-1">Development fixture</StatusBadge>}
              </div>
              <Button size="sm" variant="ghost" loading={removing === b.id} onClick={() => remove(b.id)} aria-label={`Remove ${shortDate(b.date)}`}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="flex flex-col gap-3" noValidate>
        {state.error && !state.error.fieldErrors?.length && <Alert tone="error">{state.error.message}</Alert>}
        <TextField label="Date to block" type="date" required min={data?.today} value={form.date} onChange={set('date')} error={fieldError('date')} />
        <SelectField label="Type" value={form.type} onChange={set('type')} options={TYPE_OPTIONS} />
        <TextField label="Reason" required maxLength={160} value={form.reason} onChange={set('reason')} error={fieldError('reason')}
          hint={form.type === 'PUBLIC_HOLIDAY' ? 'Holiday name, shown to customers.' : 'Internal note; customers only see “Blocked by shop”.'} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="secondary" loading={state.saving} disabled={!form.date || !form.reason.trim()}>Add Blocked Date</Button>
          <Button variant="secondary" onClick={() => setPreview(true)}>View Checkout Calendar</Button>
        </div>
      </form>
      <Dialog open={preview} onClose={() => setPreview(false)} title="Delivery date availability" className="w-[min(36rem,calc(100vw-2rem))]">
        <p className="mb-4 text-small text-muted">What customers see at checkout for an order without longer preparation times.</p>
        {preview && <DeliveryDatePicker value={previewValue} onChange={setPreviewValue} dateNote={null} />}
        <div className="mt-4 flex justify-end"><Button onClick={() => setPreview(false)}>Close</Button></div>
      </Dialog>
    </Card>
  )
}

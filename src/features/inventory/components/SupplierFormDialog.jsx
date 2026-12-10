import { useState } from 'react'
import { Alert, Button, Dialog, TextArea, TextField } from '../../../components/ui'
import { isSriLankanPhone, isValidEmail } from '../../../utils/phone.js'
import { createSupplier, updateSupplier } from '../api/inventoryApi.js'
import { errorMessage } from '../utils/inventoryFormat.js'

const FIELDS = ['name', 'contactPerson', 'phone', 'email', 'address', 'supplierType', 'notes']

/** Add or edit a supplier. Suppliers are deactivated, never deleted. */
export default function SupplierFormDialog({ supplier, types = [], onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(FIELDS.map((f) => [f, supplier?.[f] ?? ''])),
    active: supplier ? supplier.active : true,
  }))
  const [state, setState] = useState({ busy: false, error: null })
  const [validationErrors, setValidationErrors] = useState({})
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const fieldError = (name) => validationErrors[name] ?? state.error?.fieldErrors?.find((f) => f.field === name)?.message

  async function submit(e) {
    e.preventDefault()
    const errors = {}
    if (form.phone.trim() && !isSriLankanPhone(form.phone)) errors.phone = 'Use 07XXXXXXXX or +947XXXXXXXX.'
    if (form.email.trim() && !isValidEmail(form.email)) errors.email = 'Enter a valid email address.'
    setValidationErrors(errors)
    if (Object.keys(errors).length) return
    setState({ busy: true, error: null })
    const body = { ...Object.fromEntries(FIELDS.map((f) => [f, form[f].trim() || null])), active: form.active, version: supplier?.version }
    try {
      onSaved(supplier ? await updateSupplier(supplier.id, body) : await createSupplier(body))
    } catch (error) {
      setState({ busy: false, error })
    }
  }

  return (
    <Dialog open onClose={onClose} title={supplier ? 'Edit Supplier' : 'Add Supplier'} className="w-[min(40rem,calc(100vw-2rem))]">
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
        <TextField label="Supplier name" required maxLength={120} value={form.name} onChange={set('name')} error={fieldError('name')} />
        <TextField label="Contact person" maxLength={120} value={form.contactPerson} onChange={set('contactPerson')} />
        <TextField label="Phone number" type="tel" maxLength={30} value={form.phone} onChange={set('phone')} error={fieldError('phone')} placeholder="077 123 4567" hint="Use 07XXXXXXXX or +947XXXXXXXX." />
        <TextField label="Email" type="email" maxLength={254} value={form.email} onChange={set('email')} error={fieldError('email')} />
        <TextField label="Supplier type" maxLength={60} list="supplier-types" value={form.supplierType} onChange={set('supplierType')} placeholder="e.g. Teddy bear wholesaler" />
        <datalist id="supplier-types">{types.map((t) => <option key={t} value={t} />)}</datalist>
        <TextField label="Address" maxLength={300} value={form.address} onChange={set('address')} />
        <TextArea label="Notes" className="md:col-span-2" rows={2} maxLength={1000} value={form.notes} onChange={set('notes')} />
        <label className="flex items-center gap-3 text-small md:col-span-2">
          <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} className="size-4 accent-rose" />
          Active (inactive suppliers cannot receive new purchases)
        </label>
        {state.error && <Alert tone="error" className="md:col-span-2">{errorMessage(state.error)}</Alert>}
        <div className="flex justify-end gap-3 md:col-span-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={state.busy}>{supplier ? 'Save Changes' : 'Add Supplier'}</Button>
        </div>
      </form>
    </Dialog>
  )
}

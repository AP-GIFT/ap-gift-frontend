import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Card, Dialog, EmptyState, Spinner, StatusBadge } from '../../../components/ui'
import { formatPhone } from '../../../utils/phone.js'
import {
  createAddress,
  deleteAddress,
  fetchAddresses,
  makeDefaultAddress,
  updateAddress,
} from '../api/accountApi.js'
import AddressForm from '../components/AddressForm.jsx'
import { errorMessage } from '../utils/errors.js'

const MAX_ADDRESSES = 10

/** C16 Saved Addresses: list, add, edit, delete and choose the default. */
export default function AddressesPage() {
  const [state, setState] = useState({ loading: true, items: [], error: null })
  const [editing, setEditing] = useState(null) // null | 'new' | address
  const [removing, setRemoving] = useState(null)
  const [action, setAction] = useState({ busy: false, error: null, notice: null })

  const load = useCallback(() => {
    return fetchAddresses()
      .then((items) => setState({ loading: false, items, error: null }))
      .catch((error) => setState({ loading: false, items: [], error }))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function save(body) {
    if (editing === 'new') await createAddress(body)
    else await updateAddress(editing.id, body)
    setEditing(null)
    setAction({ busy: false, error: null, notice: 'Address saved.' })
    await load()
  }

  async function run(task, notice) {
    setAction({ busy: true, error: null, notice: null })
    try {
      await task()
      setAction({ busy: false, error: null, notice })
      await load()
    } catch (error) {
      setAction({ busy: false, error, notice: null })
    }
  }

  if (state.loading) return <Spinner label="Loading addresses" />
  if (state.error) return <Alert tone="error">{errorMessage(state.error)}</Alert>

  if (editing) {
    return (
      <Card>
        <h2 className="mb-4 text-2xl">{editing === 'new' ? 'Add New Address' : 'Edit Address'}</h2>
        <AddressForm
          initial={editing === 'new' ? null : editing}
          canChooseDefault={editing === 'new' ? state.items.length > 0 : !editing.isDefault}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl">Saved Addresses</h2>
          <StatusBadge tone={state.items.length >= MAX_ADDRESSES ? 'warning' : 'neutral'}>
            {state.items.length} / {MAX_ADDRESSES} saved
          </StatusBadge>
        </div>
        <Button onClick={() => setEditing('new')} disabled={state.items.length >= MAX_ADDRESSES}>
          Add New Address
        </Button>
      </div>
      {state.items.length >= MAX_ADDRESSES && (
        <Alert tone="info">You can save up to {MAX_ADDRESSES} addresses. Delete one to add another.</Alert>
      )}
      {action.notice && <Alert tone="success">{action.notice}</Alert>}
      {action.error && <Alert tone="error">{errorMessage(action.error)}</Alert>}
      {state.items.length === 0 ? (
        <EmptyState
          title="No saved addresses yet"
          description="Save a delivery address to check out faster."
          action={<Button onClick={() => setEditing('new')}>Add New Address</Button>}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {state.items.map((a) => (
            <li key={a.id}>
              <Card className="flex h-full flex-col gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl">{a.label}</h3>
                  {a.isDefault && <StatusBadge tone="info">Default</StatusBadge>}
                </div>
                <address className="not-italic text-small text-muted">
                  <span className="block text-body text-ink">{a.recipientName}</span>
                  {formatPhone(a.recipientPhone)}
                  <br />
                  {a.addressLine1}
                  {a.addressLine2 && `, ${a.addressLine2}`}
                  <br />
                  {a.city}, {a.district} {a.postalCode}
                </address>
                {a.deliveryNotes && <p className="text-caption text-muted">Note: {a.deliveryNotes}</p>}
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(a)} disabled={action.busy}>
                    Edit
                  </Button>
                  {!a.isDefault && (
                    <Button size="sm" variant="ghost" disabled={action.busy}
                      onClick={() => run(() => makeDefaultAddress(a.id), `${a.label} is now your default address.`)}>
                      Set as Default
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="text-danger" onClick={() => setRemoving(a)} disabled={action.busy}>
                    Delete
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={Boolean(removing)} onClose={() => setRemoving(null)} title="Delete this address?">
        <p className="text-body text-muted">
          {removing?.label} will be removed from your saved addresses. Orders already placed keep their delivery details.
        </p>
        <div className="mt-6 flex gap-3">
          <Button variant="danger" loading={action.busy}
            onClick={() => {
              const target = removing
              setRemoving(null)
              run(() => deleteAddress(target.id), 'Address deleted.')
            }}>
            Delete
          </Button>
          <Button variant="ghost" onClick={() => setRemoving(null)}>Cancel</Button>
        </div>
      </Dialog>
    </div>
  )
}

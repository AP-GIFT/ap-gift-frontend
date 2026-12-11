import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alert, Button, Dialog, EmptyState, SelectField, Spinner, StatusBadge, TextArea, TextField } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import {
  attachExpenseReceipt,
  createExpense,
  createExpenseCategory,
  fetchExpense,
  fetchExpenseCategories,
  fetchExpenses,
  updateExpense,
  updateExpenseCategory,
  voidExpense,
} from '../api/financeApi.js'
import PrivateFileButton from '../components/PrivateFileButton.jsx'
import { PAYOUT_METHODS, payoutLabel, todayInColombo } from '../utils/financeFormat.js'
import { amountProblem, newIdempotencyKey, receiptProblem } from '../utils/paymentFormat.js'

const blank = () => ({ expenseDate: todayInColombo(), categoryId: '', payee: '', amount: '', paymentMethod: 'CASH', orderReference: '', externalReference: '', notes: '', reason: '' })

/** Add or correct an expense. Corrections need a reason and are kept in the history; duplicates are confirmed. */
function ExpenseFormDialog({ open, expense, orderReference, categories, onClose, onSaved }) {
  const [form, setForm] = useState(blank())
  const [key, setKey] = useState(null)
  const [duplicate, setDuplicate] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState(null)
  const token = open ? expense?.id ?? 'new' : null
  if (token !== last) {
    setLast(token)
    setError(null)
    setDuplicate(null)
    setKey(newIdempotencyKey())
    setForm(expense ? {
      expenseDate: expense.expenseDate, categoryId: String(expense.categoryId), payee: expense.payee, amount: expense.amount,
      paymentMethod: expense.paymentMethod, orderReference: expense.orderReference ?? '', externalReference: expense.externalReference ?? '',
      notes: expense.notes ?? '', reason: '',
    } : { ...blank(), orderReference })
  }
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setDuplicate(null) }
  const options = [{ value: '', label: 'Choose a category' }, ...categories
    .filter((c) => c.active || String(c.id) === form.categoryId).map((c) => ({ value: String(c.id), label: c.active ? c.name : `${c.name} (hidden)` }))]

  async function submit(e, confirmDuplicate = false) {
    e?.preventDefault()
    const problem = amountProblem(form.amount)
    if (problem) return setError({ message: problem })
    if (!form.categoryId || !form.payee.trim()) return setError({ message: 'Choose a category and enter who was paid.' })
    if (expense && !form.reason.trim()) return setError({ message: 'Give the reason for this correction.' })
    setBusy(true)
    setError(null)
    const body = {
      ...form, categoryId: Number(form.categoryId), orderReference: form.orderReference.trim() || null,
      externalReference: form.externalReference.trim() || null, notes: form.notes.trim() || null, confirmDuplicate,
      ...(expense ? { version: expense.version } : {}),
    }
    try {
      const saved = expense ? await updateExpense(expense.id, body) : await createExpense(body, key)
      onSaved(saved)
    } catch (err) {
      if (err.code === 'DUPLICATE_EXPENSE_SUSPECTED') setDuplicate(err.message)
      else setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={expense ? `Edit ${expense.reference}` : 'Add Expense'} className="w-[min(40rem,calc(100vw-2rem))]">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={submit} noValidate>
        <TextField label="Date" type="date" required max={todayInColombo()} value={form.expenseDate} onChange={(e) => set({ expenseDate: e.target.value })} />
        <SelectField label="Category" required value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })} options={options} />
        <TextField label="Payee" required maxLength={150} value={form.payee} onChange={(e) => set({ payee: e.target.value })} />
        <TextField label="Amount (LKR)" inputMode="decimal" required value={form.amount} onChange={(e) => set({ amount: e.target.value })} />
        <SelectField label="Paid by" value={form.paymentMethod} onChange={(e) => set({ paymentMethod: e.target.value })} options={PAYOUT_METHODS} />
        <TextField label="Linked order (optional)" placeholder="APG-2026-00001" value={form.orderReference} onChange={(e) => set({ orderReference: e.target.value })}
          hint="Linking makes it a direct cost of that order" />
        <TextField label="Invoice or reference (optional)" maxLength={100} value={form.externalReference} onChange={(e) => set({ externalReference: e.target.value })} />
        <TextArea label="Notes (optional)" rows={2} maxLength={1000} className="sm:col-span-2" value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
        {expense && <TextArea label="Reason for correction" required rows={2} maxLength={300} className="sm:col-span-2" value={form.reason} onChange={(e) => set({ reason: e.target.value })} />}
        <p className="text-caption text-muted sm:col-span-2">Supplier purchases and outsourced job costs are paid under Payments, not here, so they are never counted twice.</p>
        {duplicate && (
          <div className="sm:col-span-2">
            <Alert tone="info">Possible duplicate: {duplicate}</Alert>
            <Button className="mt-2" size="sm" variant="secondary" loading={busy} onClick={() => submit(null, true)}>Save anyway</Button>
          </div>
        )}
        {error && <Alert tone="error" className="sm:col-span-2">{error.message}</Alert>}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy && !duplicate}>{expense ? 'Save Correction' : 'Add Expense'}</Button>
        </div>
      </form>
    </Dialog>
  )
}

const ACTION_LABEL = { CREATED: 'Created', UPDATED: 'Corrected', RECEIPT_ATTACHED: 'Receipt attached', VOIDED: 'Voided' }

/** Expense details: receipt, correction history, void with reason. */
function ExpenseDetailDialog({ id, categories, onClose, onEdit, onChanged }) {
  const remote = useRemote(() => (id ? fetchExpense(id) : Promise.resolve(null)), `expense-${id}`)
  const [reason, setReason] = useState('')
  const [voiding, setVoiding] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const d = remote.data
  const e = d?.expense
  const catName = (cid) => categories.find((c) => c.id === cid)?.name ?? cid

  async function upload(file) {
    const problem = receiptProblem(file)
    if (problem) return setError({ message: problem })
    setBusy(true)
    setError(null)
    try { await attachExpenseReceipt(e.id, file); remote.reload(); onChanged() } catch (err) { setError(err) } finally { setBusy(false) }
  }
  async function doVoid() {
    if (!reason.trim()) return setError({ message: 'Give the reason for voiding.' })
    setBusy(true)
    setError(null)
    try { await voidExpense(e.id, reason, e.version); setVoiding(false); remote.reload(); onChanged() } catch (err) { setError(err) } finally { setBusy(false) }
  }

  return (
    <Dialog open={!!id} onClose={onClose} title={e ? `Expense ${e.reference}` : 'Expense'} className="w-[min(40rem,calc(100vw-2rem))]">
      {!e ? <Spinner label="Loading" /> : (
        <div className="flex flex-col gap-4 text-small">
          <dl className="grid grid-cols-2 gap-2">
            <dt className="text-muted">Date</dt><dd className="text-right">{formatDate(e.expenseDate)}</dd>
            <dt className="text-muted">Category</dt><dd className="text-right">{e.categoryName}</dd>
            <dt className="text-muted">Payee</dt><dd className="text-right">{e.payee}</dd>
            <dt className="text-muted">Amount</dt><dd className="text-right font-semibold">{formatMoney(e.amount)}</dd>
            <dt className="text-muted">Paid by</dt><dd className="text-right">{payoutLabel(e.paymentMethod)}</dd>
            <dt className="text-muted">Type</dt><dd className="text-right">{e.orderReference ? <>Direct cost of <Link className="text-rose" to={`/owner/orders/${encodeURIComponent(e.orderReference)}`}>{e.orderReference}</Link></> : 'General expense'}</dd>
            {e.externalReference && <><dt className="text-muted">Reference</dt><dd className="text-right">{e.externalReference}</dd></>}
            <dt className="text-muted">Status</dt><dd className="text-right"><StatusBadge tone={e.status === 'VOIDED' ? 'danger' : 'success'}>{e.status === 'VOIDED' ? 'Voided' : 'Active'}</StatusBadge></dd>
          </dl>
          {e.notes && <p>{e.notes}</p>}
          {e.voidReason && <Alert tone="info">Voided: {e.voidReason}</Alert>}
          <div className="flex flex-wrap items-center gap-3">
            {e.receiptUrl ? <PrivateFileButton url={e.receiptUrl} label={`Receipt: ${e.receiptName}`} /> : <span className="text-muted">No receipt attached</span>}
            {e.status === 'ACTIVE' && (
              <label className="cursor-pointer text-rose underline">
                {e.receiptUrl ? 'Replace receipt' : 'Attach receipt'}
                <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(ev) => ev.target.files[0] && upload(ev.target.files[0])} />
              </label>
            )}
          </div>
          <div>
            <h3 className="text-label font-semibold">Correction history</h3>
            <ol className="mt-2 flex flex-col gap-2">
              {d.history.map((h) => (
                <li key={h.id} className="rounded-input border border-border p-2">
                  <span className="font-semibold">{ACTION_LABEL[h.action] ?? h.action}</span> · {formatDate(h.at, { dateStyle: 'medium', timeStyle: 'short' })}
                  {h.reason && <span className="block text-caption">Reason: {h.reason}</span>}
                  <span className="block text-caption text-muted">{formatDate(h.snapshot.expenseDate)} · {catName(h.snapshot.categoryId)} · {h.snapshot.payee} · {formatMoney(h.snapshot.amount)}{h.snapshot.orderReference ? ` · ${h.snapshot.orderReference}` : ''}</span>
                </li>
              ))}
            </ol>
          </div>
          {voiding && <TextArea label="Reason for voiding" rows={2} maxLength={300} value={reason} onChange={(ev) => setReason(ev.target.value)} />}
          {error && <Alert tone="error">{error.message}</Alert>}
          <div className="flex flex-wrap justify-end gap-2">
            {e.status === 'ACTIVE' && !voiding && <Button variant="ghost" className="text-danger" onClick={() => setVoiding(true)}>Void</Button>}
            {voiding && <Button variant="danger" loading={busy} onClick={doVoid}>Confirm Void</Button>}
            {e.status === 'ACTIVE' && <Button variant="secondary" onClick={() => onEdit(e)}>Edit</Button>}
            <Button onClick={onClose}>Close</Button>
          </div>
        </div>
      )}
    </Dialog>
  )
}

/** Manage expense categories: add, rename, hide (categories in use are never deleted). */
function CategoriesDialog({ open, categories, onClose, onChanged }) {
  const [name, setName] = useState('')
  const [error, setError] = useState(null)
  async function run(action) {
    setError(null)
    try { await action(); onChanged() } catch (err) { setError(err) }
  }
  return (
    <Dialog open={open} onClose={onClose} title="Expense Categories">
      <ul className="flex flex-col gap-2 text-small">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2 rounded-input border border-border p-2">
            <span className={c.active ? '' : 'text-muted'}>{c.name}<span className="block text-caption text-muted">{c.expenseCount} expense(s){c.active ? '' : ' · hidden'}</span></span>
            <Button size="sm" variant="ghost" onClick={() => run(() => updateExpenseCategory(c.id, { active: !c.active, version: c.version }))}>{c.active ? 'Hide' : 'Show'}</Button>
          </li>
        ))}
      </ul>
      <form className="mt-4 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); run(() => createExpenseCategory({ name }).then(() => setName(''))) }}>
        <TextField label="New category" className="flex-1" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" disabled={!name.trim()}>Add</Button>
      </form>
      {error && <Alert tone="error" className="mt-3">{error.message}</Alert>}
      <div className="mt-4 flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>
    </Dialog>
  )
}

/** A12 Expense Management: filters, list with totals, add/edit/void, receipts, categories. */
export default function OwnerExpensesPage() {
  const [params, setParams] = useSearchParams()
  const f = Object.fromEntries(['from', 'to', 'categoryId', 'status', 'kind', 'q', 'orderReference', 'page'].map((k) => [k, params.get(k) ?? '']))
  const page = Number(f.page || 0)
  const list = useRemote(() => fetchExpenses({ ...f, page, size: 10 }), params.toString())
  const cats = useRemote(() => fetchExpenseCategories(), 'categories')
  const [dialog, setDialog] = useState(null) // { type: 'form'|'detail'|'categories', expense?, id? }
  const categories = cats.data ?? []
  const setParam = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries({ ...patch, page: patch.page ?? '' }).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
    setParams(next)
  }
  const data = list.data
  const reloadAll = () => { list.reload(); cats.reload() }

  return (
    <div>
      <p className="text-caption font-semibold uppercase text-rose">Workspace / Finance</p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl">Expense Management</h1>
          <p className="text-small text-muted">Record business expenses with receipts. Corrections and voids keep a full history.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setDialog({ type: 'categories' })}>Categories</Button>
          <Button onClick={() => setDialog({ type: 'form' })}>Add Expense</Button>
        </div>
      </div>

      <form className="mt-6 grid gap-3 rounded-card border border-border bg-surface p-4 md:grid-cols-3 xl:grid-cols-6" onSubmit={(e) => { e.preventDefault(); setParam({ q: new FormData(e.currentTarget).get('q') }) }}>
        <TextField label="Search" name="q" defaultValue={f.q} placeholder="Payee, reference or note" />
        <TextField label="From" type="date" value={f.from} onChange={(e) => setParam({ from: e.target.value })} />
        <TextField label="To" type="date" value={f.to} onChange={(e) => setParam({ to: e.target.value })} />
        <SelectField label="Category" value={f.categoryId} onChange={(e) => setParam({ categoryId: e.target.value })} options={[{ value: '', label: 'All categories' }, ...categories.map((c) => ({ value: String(c.id), label: c.name }))]} />
        <SelectField label="Type" value={f.kind} onChange={(e) => setParam({ kind: e.target.value })} options={[{ value: '', label: 'All types' }, { value: 'GENERAL', label: 'General' }, { value: 'DIRECT_ORDER_COST', label: 'Linked to an order' }]} />
        <SelectField label="Status" value={f.status} onChange={(e) => setParam({ status: e.target.value })} options={[{ value: '', label: 'Active and voided' }, { value: 'ACTIVE', label: 'Active' }, { value: 'VOIDED', label: 'Voided' }]} />
      </form>

      {f.orderReference && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-small">
          <p>
            Expenses for <Link className="font-semibold text-rose underline" to={`/owner/orders/${encodeURIComponent(f.orderReference)}`}>{f.orderReference}</Link>
          </p>
          <button type="button" className="py-1 text-rose underline" onClick={() => setParam({ orderReference: '' })}>Clear order filter</button>
        </div>
      )}
      {list.error && <Alert tone="error" className="mt-4">{list.error.message}</Alert>}
      {data && <p className="mt-4 text-small">Total of active expenses shown: <span className="font-semibold">{formatMoney(data.activeTotal)}</span> · {data.page.totalElements} record(s)</p>}
      {!data ? <Spinner label="Loading expenses" /> : data.page.content.length === 0 ? (
        <EmptyState className="mt-4" title="No expenses match"
          description={f.orderReference ? 'Use Add Expense to record a direct cost for this order.' : 'Add rent, utilities, packaging and other business expenses here.'} />
      ) : (
        <div className="mt-3 overflow-x-auto rounded-card border border-border bg-surface">
          <table className="w-full min-w-[980px] text-small">
            <thead className="bg-rose-pale text-left">
              <tr>{['Date', 'Reference', 'Category', 'Payee', 'Amount', 'Paid by', 'Linked order', 'Receipt', 'Status', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.page.content.map((e) => (
                <tr key={e.id} className={e.status === 'VOIDED' ? 'text-muted' : undefined}>
                  <td className="px-4 py-3">{formatDate(e.expenseDate)}</td>
                  <td className="px-4 py-3 font-semibold">{e.reference}</td>
                  <td className="px-4 py-3">{e.categoryName}</td>
                  <td className="px-4 py-3">{e.payee}</td>
                  <td className={e.status === 'VOIDED' ? 'px-4 py-3 line-through' : 'px-4 py-3'}>{formatMoney(e.amount)}</td>
                  <td className="px-4 py-3">{payoutLabel(e.paymentMethod)}</td>
                  <td className="px-4 py-3">{e.orderReference ?? '—'}</td>
                  <td className="px-4 py-3">{e.receiptUrl ? <PrivateFileButton url={e.receiptUrl} label="View" /> : '—'}</td>
                  <td className="px-4 py-3"><StatusBadge tone={e.status === 'VOIDED' ? 'danger' : 'success'}>{e.status === 'VOIDED' ? 'Voided' : 'Active'}</StatusBadge></td>
                  <td className="px-4 py-3"><button type="button" className="font-semibold text-rose" onClick={() => setDialog({ type: 'detail', id: e.id })}>Details</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.page.totalPages > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={page + 1 >= data.page.totalPages} onClick={() => setParam({ page: String(page + 1) })}>Next</Button>
        </div>
      )}
      <div className="mt-6 rounded-card bg-cream p-5 text-small">
        <p className="font-semibold">Avoid double counting</p>
        <p className="mt-1">An expense linked to an order is counted once, as a direct cost of that order. Supplier purchases and outsourced job costs are recorded under Payments and are not expenses.</p>
      </div>

      <ExpenseFormDialog open={dialog?.type === 'form'} expense={dialog?.expense} orderReference={f.orderReference} categories={categories} onClose={() => setDialog(null)}
        onSaved={(saved) => { reloadAll(); setDialog({ type: 'detail', id: saved.expense.id }) }} />
      <ExpenseDetailDialog key={dialog?.type === 'detail' ? dialog.id : 'none'} id={dialog?.type === 'detail' ? dialog.id : null} categories={categories}
        onClose={() => setDialog(null)} onEdit={(e) => setDialog({ type: 'form', expense: e })} onChanged={reloadAll} />
      <CategoriesDialog open={dialog?.type === 'categories'} categories={categories} onClose={() => setDialog(null)} onChanged={reloadAll} />
    </div>
  )
}

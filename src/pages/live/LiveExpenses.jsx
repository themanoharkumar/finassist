import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import api from '../../services/api.js'
import { formatApiError } from '../../utils/apiError.js'
import {
  CoralDialog,
  EmptyState,
  ErrorNotice,
  Field,
  LoadingRows,
  PageHeader,
  SuccessNotice,
  fmtDate,
  inr,
} from '../../components/ui/LedgerUI.jsx'

const CATEGORIES = [
  'Office Rent', 'Utilities', 'Internet & Telecom', 'Software & Cloud', 'Equipment',
  'Travel', 'Reimbursement', 'Marketing', 'Maintenance', 'Office Supplies', 'Other',
]

export default function LiveExpenses({ role }) {
  const isAdmin = role === 'administrator'
  const [rows, setRows] = useState([])
  const [knownCategories, setKnownCategories] = useState(CATEGORIES)
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/expenses/', { params: category ? { category } : {} })
      const list = Array.isArray(data) ? data : []
      setRows(list)
      setKnownCategories((prev) => Array.from(new Set([...prev, ...list.map((e) => e.category).filter(Boolean)])))
    } catch (err) {
      setError(formatApiError(err, 'Could not load expenses.'))
    } finally {
      setLoading(false)
    }
  }, [category])

  useEffect(() => {
    load()
  }, [load])

  const total = rows.reduce((sum, item) => sum + Number(item.amount || 0), 0)

  const submit = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const payload = {
      title: String(f.get('title') || '').trim(),
      category: String(f.get('category') || '') || null,
      amount: Number(f.get('amount') || 0),
      expense_date: String(f.get('expense_date')),
      description: String(f.get('description') || '').trim() || null,
    }
    setSaving(true)
    setError('')
    try {
      await api.post('/expenses/', payload)
      setOpen(false)
      setNotice('Expense recorded.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not record expense.'))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (item) => {
    if (!window.confirm(`Delete expense "${item.title}"?`)) return
    setError('')
    try {
      await api.delete(`/expenses/${item.id}`)
      setNotice('Expense deleted.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not delete expense.'))
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAdmin ? 'Finance & expenses' : 'Expenses'}
        description={isAdmin ? 'Organization expense ledger and category tracking.' : 'Submit and track your recorded expenses.'}
        actions={
          <button type="button" onClick={() => setOpen(true)} className="coral-btn coral-btn-primary">
            <Plus size={15} />
            Record expense
          </button>
        }
      />

      <ErrorNotice message={error} onRetry={load} />
      <SuccessNotice message={notice} onDismiss={() => setNotice('')} />

      <section className="coral-sheet overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] px-5 py-3">
          <p className="text-sm text-[var(--color-muted)]">
            Showing <span className="fig font-medium text-[var(--color-ink)]">{rows.length}</span> entries totaling{' '}
            <span className="fig font-medium text-[var(--color-ink)]">{inr(total)}</span>
          </p>
          <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="coral-select w-full sm:w-56">
            <option value="">All categories</option>
            {knownCategories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {loading ? (
          <LoadingRows />
        ) : rows.length ? (
          <div className="overflow-x-auto">
            <table className="coral-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th className="text-right">Amount</th>
                  <th>Notes</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id}>
                    <td className="font-medium text-[var(--color-ink)]">{e.title}</td>
                    <td>{e.category || 'Uncategorized'}</td>
                    <td className="fig whitespace-nowrap">{fmtDate(e.expense_date)}</td>
                    <td className="fig text-right font-medium text-[var(--color-ink)]">{inr(e.amount)}</td>
                    <td className="max-w-xs truncate">{e.description || '—'}</td>
                    {isAdmin && (
                      <td>
                        <button type="button" onClick={() => remove(e)} className="coral-btn coral-btn-danger min-h-8 px-2.5 text-xs">
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No expenses recorded" description="Use Record expense to add your first ledger entry." />
        )}
      </section>

      <CoralDialog open={open} title="Record expense" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Title"><input name="title" required minLength={2} maxLength={150} className="coral-input" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category">
              <select name="category" className="coral-select">
                {knownCategories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Amount (INR)"><input name="amount" type="number" min="0.01" step="0.01" required className="coral-input fig" /></Field>
            <Field label="Date"><input name="expense_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required className="coral-input fig" /></Field>
          </div>
          <Field label="Description"><textarea name="description" className="coral-textarea" /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="coral-btn coral-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="coral-btn coral-btn-primary">{saving ? 'Saving…' : 'Save expense'}</button>
          </div>
        </form>
      </CoralDialog>
    </div>
  )
}

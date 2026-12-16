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
} from '../../components/ui/LedgerUI.jsx'

export default function LiveDepartments() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/departments/')
      setRows(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load departments.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const submit = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const payload = {
      name: String(f.get('name') || '').trim(),
      description: String(f.get('description') || '').trim() || null,
    }
    setSaving(true)
    setError('')
    try {
      if (editing) {
        await api.put(`/departments/${editing.id}`, payload)
        setNotice('Department updated.')
      } else {
        await api.post('/departments/', payload)
        setNotice('Department created.')
      }
      setOpen(false)
      setEditing(null)
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not save department.'))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name}"?`)) return
    setError('')
    try {
      await api.delete(`/departments/${dept.id}`)
      setNotice('Department deleted.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not delete department.'))
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Departments"
        description="Organize employees, managers, tasks, and projects into scoped departments."
        actions={
          <button type="button" onClick={() => { setEditing(null); setOpen(true) }} className="coral-btn coral-btn-primary">
            <Plus size={15} />
            New department
          </button>
        }
      />

      <ErrorNotice message={error} onRetry={load} />
      <SuccessNotice message={notice} onDismiss={() => setNotice('')} />

      <section className="coral-sheet overflow-hidden">
        {loading ? (
          <LoadingRows />
        ) : rows.length ? (
          <div className="overflow-x-auto">
            <table className="coral-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Description</th>
                  <th className="text-right">Employees</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.id}>
                    <td className="font-medium text-[var(--color-ink)]">{d.name}</td>
                    <td>{d.description || '—'}</td>
                    <td className="fig text-right">{d.employee_count ?? 0}</td>
                    <td className="fig">{fmtDate(d.created_at)}</td>
                    <td className="whitespace-nowrap">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => { setEditing(d); setOpen(true) }} className="coral-btn coral-btn-secondary min-h-8 px-2.5 text-xs">Edit</button>
                        <button type="button" onClick={() => remove(d)} className="coral-btn coral-btn-danger min-h-8 px-2.5 text-xs">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No departments yet"
            description="Create your first department to enable manager-scoped teams and reporting."
            action={<button type="button" onClick={() => { setEditing(null); setOpen(true) }} className="coral-btn coral-btn-primary">Create department</button>}
          />
        )}
      </section>

      <CoralDialog open={open} title={editing ? 'Edit department' : 'Create department'} onClose={() => { setOpen(false); setEditing(null) }}>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Department name">
            <input name="name" defaultValue={editing?.name || ''} required minLength={2} maxLength={100} className="coral-input" />
          </Field>
          <Field label="Description">
            <textarea name="description" defaultValue={editing?.description || ''} className="coral-textarea" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setOpen(false); setEditing(null) }} className="coral-btn coral-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="coral-btn coral-btn-primary">{saving ? 'Saving…' : 'Save department'}</button>
          </div>
        </form>
      </CoralDialog>
    </div>
  )
}

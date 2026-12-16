import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import api from '../../services/api.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatApiError } from '../../utils/apiError.js'
import {
  CoralDialog,
  EmptyState,
  ErrorNotice,
  Field,
  LoadingRows,
  PageHeader,
  StatusStamp,
  SuccessNotice,
  fmtDate,
} from '../../components/ui/LedgerUI.jsx'

export default function LiveTasks({ role }) {
  const { user } = useAuth()
  const canAssign = role === 'administrator' || role === 'manager'
  const [rows, setRows] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [taskRes, empRes] = await Promise.all([
        api.get('/tasks/'),
        canAssign ? api.get('/employees/').catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      ])
      setRows(Array.isArray(taskRes.data) ? taskRes.data : [])
      setEmployees(Array.isArray(empRes.data) ? empRes.data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load tasks.'))
    } finally {
      setLoading(false)
    }
  }, [canAssign])

  useEffect(() => {
    load()
  }, [load])

  const submit = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const payload = {
      title: String(f.get('title') || '').trim(),
      description: String(f.get('description') || '').trim() || null,
      category: String(f.get('category') || '').trim() || null,
      priority: String(f.get('priority') || 'medium'),
      due_date: String(f.get('due_date') || '') || null,
    }
    if (canAssign && f.get('assigned_to')) payload.assigned_to = String(f.get('assigned_to'))
    setSaving(true)
    setError('')
    try {
      await api.post('/tasks/', payload)
      setOpen(false)
      setNotice('Task created.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not create task.'))
    } finally {
      setSaving(false)
    }
  }

  const updateStatus = async (task, status) => {
    setError('')
    try {
      await api.patch(`/tasks/${task.id}`, { status })
      setNotice('Task updated.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not update task.'))
    }
  }

  const remove = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return
    setError('')
    try {
      await api.delete(`/tasks/${task.id}`)
      setNotice('Task deleted.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not delete task.'))
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks"
        description="Track deliverables, due dates, and ownership across your workspace."
        actions={
          <button type="button" onClick={() => setOpen(true)} className="coral-btn coral-btn-primary">
            <Plus size={15} />
            New task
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
                  <th>Task</th>
                  <th>Assignee</th>
                  <th>Priority</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <p className="font-medium text-[var(--color-ink)]">{t.title}</p>
                      {t.description && <p className="mt-0.5 max-w-md text-xs text-[var(--color-muted)]">{t.description}</p>}
                    </td>
                    <td>{t.assignee_name || 'Unassigned'}</td>
                    <td><StatusStamp status={t.priority} /></td>
                    <td className="fig whitespace-nowrap">{fmtDate(t.due_date)}</td>
                    <td><StatusStamp status={t.status} /></td>
                    <td className="whitespace-nowrap">
                      <div className="flex gap-1.5">
                        {t.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => updateStatus(t, t.status === 'pending' ? 'in_progress' : 'completed')}
                            className="coral-btn coral-btn-secondary min-h-8 px-2.5 text-xs"
                          >
                            {t.status === 'pending' ? 'Start' : 'Complete'}
                          </button>
                        )}
                        {(canAssign || t.created_by === user?.id) && (
                          <button type="button" onClick={() => remove(t)} className="coral-btn coral-btn-danger min-h-8 px-2.5 text-xs">Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No tasks yet" description="Create a task to track finance or operations work." />
        )}
      </section>

      <CoralDialog open={open} title="New task" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Title"><input name="title" required minLength={2} maxLength={200} className="coral-input" /></Field>
          <Field label="Description"><textarea name="description" className="coral-textarea" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category"><input name="category" placeholder="Finance, Payroll, Audit" className="coral-input" /></Field>
            <Field label="Priority">
              <select name="priority" defaultValue="medium" className="coral-select">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </Field>
            <Field label="Due date"><input name="due_date" type="date" className="coral-input fig" /></Field>
            {canAssign && (
              <Field label="Assign to">
                <select name="assigned_to" className="coral-select">
                  <option value="">Myself</option>
                  {employees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
                </select>
              </Field>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="coral-btn coral-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="coral-btn coral-btn-primary">{saving ? 'Saving…' : 'Create task'}</button>
          </div>
        </form>
      </CoralDialog>
    </div>
  )
}

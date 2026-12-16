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
  StatusStamp,
  SuccessNotice,
  fmtDate,
  inrShort,
} from '../../components/ui/LedgerUI.jsx'

export default function LiveProjects({ role }) {
  const isAdmin = role === 'administrator'
  const [rows, setRows] = useState([])
  const [departments, setDepartments] = useState([])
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
      const [projRes, deptRes] = await Promise.all([
        api.get('/projects/'),
        api.get('/departments/').catch(() => ({ data: [] })),
      ])
      setRows(Array.isArray(projRes.data) ? projRes.data : [])
      setDepartments(Array.isArray(deptRes.data) ? deptRes.data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load projects.'))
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
      budget: Number(f.get('budget') || 0),
      spent: Number(f.get('spent') || 0),
      progress: Number(f.get('progress') || 0),
      priority: String(f.get('priority') || 'medium'),
      status: String(f.get('status') || 'planning'),
      due_date: String(f.get('due_date') || '') || null,
    }
    if (!editing) {
      payload.code = String(f.get('code') || '').trim() || null
      payload.department_id = String(f.get('department_id') || '') || null
      payload.start_date = String(f.get('start_date') || '') || null
    }
    setSaving(true)
    setError('')
    try {
      if (editing) {
        await api.put(`/projects/${editing.id}`, payload)
        setNotice('Project updated.')
      } else {
        await api.post('/projects/', payload)
        setNotice('Project created.')
      }
      setOpen(false)
      setEditing(null)
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not save project.'))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (proj) => {
    if (!window.confirm(`Delete project "${proj.name}"?`)) return
    setError('')
    try {
      await api.delete(`/projects/${proj.id}`)
      setNotice('Project deleted.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not delete project.'))
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Projects"
        description="Track allocated budgets, spend, progress, and delivery schedules."
        actions={
          <button type="button" onClick={() => { setEditing(null); setOpen(true) }} className="coral-btn coral-btn-primary">
            <Plus size={15} />
            New project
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
                  <th>Project</th>
                  <th className="text-right">Budget</th>
                  <th className="text-right">Spent</th>
                  <th className="text-right">Progress</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <p className="font-medium text-[var(--color-ink)]">{p.name}</p>
                      {p.description && <p className="max-w-sm truncate text-xs text-[var(--color-muted)]">{p.description}</p>}
                    </td>
                    <td className="fig text-right">{inrShort(p.budget)}</td>
                    <td className="fig text-right">{inrShort(p.spent)}</td>
                    <td className="fig text-right">{p.progress}%</td>
                    <td className="fig whitespace-nowrap">{fmtDate(p.due_date)}</td>
                    <td><StatusStamp status={p.status} /></td>
                    <td className="whitespace-nowrap">
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => { setEditing(p); setOpen(true) }} className="coral-btn coral-btn-secondary min-h-8 px-2.5 text-xs">Edit</button>
                        {isAdmin && (
                          <button type="button" onClick={() => remove(p)} className="coral-btn coral-btn-danger min-h-8 px-2.5 text-xs">Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No projects yet" description="Create a project to monitor budgets and milestones." />
        )}
      </section>

      <CoralDialog open={open} title={editing ? 'Edit project' : 'Create project'} onClose={() => { setOpen(false); setEditing(null) }}>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Project name"><input name="name" defaultValue={editing?.name || ''} required minLength={2} className="coral-input" /></Field>
          <Field label="Description"><textarea name="description" defaultValue={editing?.description || ''} className="coral-textarea" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            {!editing && <Field label="Code (optional)"><input name="code" className="coral-input fig" /></Field>}
            {!editing && (
              <Field label="Department">
                <select name="department_id" className="coral-select">
                  <option value="">None</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </Field>
            )}
            <Field label="Budget (INR)"><input name="budget" type="number" min="0" step="0.01" defaultValue={editing?.budget ?? 0} className="coral-input fig" /></Field>
            <Field label="Spent (INR)"><input name="spent" type="number" min="0" step="0.01" defaultValue={editing?.spent ?? 0} className="coral-input fig" /></Field>
            <Field label="Progress (%)"><input name="progress" type="number" min="0" max="100" defaultValue={editing?.progress ?? 0} className="coral-input fig" /></Field>
            <Field label="Priority">
              <select name="priority" defaultValue={editing?.priority || 'medium'} className="coral-select">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </Field>
            <Field label="Status">
              <select name="status" defaultValue={editing?.status || 'planning'} className="coral-select">
                <option value="upcoming">Upcoming</option>
                <option value="planning">Planning</option>
                <option value="ongoing">Ongoing</option>
                <option value="on_hold">On hold</option>
                <option value="completed">Completed</option>
                <option value="delayed">Delayed</option>
              </select>
            </Field>
            {!editing && <Field label="Start date"><input name="start_date" type="date" className="coral-input fig" /></Field>}
            <Field label="Due date"><input name="due_date" type="date" defaultValue={editing?.due_date || ''} className="coral-input fig" /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setOpen(false); setEditing(null) }} className="coral-btn coral-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="coral-btn coral-btn-primary">{saving ? 'Saving…' : 'Save project'}</button>
          </div>
        </form>
      </CoralDialog>
    </div>
  )
}

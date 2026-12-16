import { useCallback, useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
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

export default function LiveEmployees({ role }) {
  const isAdmin = role === 'administrator'
  const [rows, setRows] = useState([])
  const [departments, setDepartments] = useState([])
  const [query, setQuery] = useState('')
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
      const [empRes, deptRes] = await Promise.all([
        api.get('/employees/', { params: query.trim() ? { search: query.trim() } : {} }),
        api.get('/departments/').catch(() => ({ data: [] })),
      ])
      setRows(Array.isArray(empRes.data) ? empRes.data : [])
      setDepartments(Array.isArray(deptRes.data) ? deptRes.data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load employees.'))
    } finally {
      setLoading(false)
    }
  }, [query])

  useEffect(() => {
    const t = setTimeout(load, 200)
    return () => clearTimeout(t)
  }, [load])

  const deptName = (id) => departments.find((d) => d.id === id)?.name || 'Unassigned'

  const submit = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const payload = {
      full_name: String(f.get('full_name') || '').trim(),
      email: String(f.get('email') || '').trim(),
      phone: String(f.get('phone') || '').trim() || null,
      designation: String(f.get('designation') || '').trim() || null,
      department_id: String(f.get('department_id') || '') || null,
      role: String(f.get('role') || 'employee'),
      employment_status: String(f.get('employment_status') || 'active'),
      salary: f.get('salary') ? Number(f.get('salary')) : null,
    }
    if (!editing && f.get('employee_code')) payload.employee_code = String(f.get('employee_code')).trim()

    setSaving(true)
    setError('')
    try {
      if (editing) {
        await api.put(`/employees/${editing.id}`, payload)
        setNotice('Employee updated.')
      } else {
        await api.post('/employees/', payload)
        setNotice('Employee added to the directory.')
      }
      setOpen(false)
      setEditing(null)
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not save employee.'))
    } finally {
      setSaving(false)
    }
  }

  const deactivate = async (emp) => {
    if (!window.confirm(`Mark ${emp.full_name} as inactive?`)) return
    setError('')
    try {
      await api.delete(`/employees/${emp.id}`)
      setNotice(`${emp.full_name} marked inactive.`)
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not deactivate employee.'))
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAdmin ? 'Employees' : 'Team roster'}
        description={isAdmin ? 'Manage organization staff, roles, department assignments, and salaries.' : 'Active personnel assigned to your department.'}
        actions={
          isAdmin && (
            <button type="button" onClick={() => { setEditing(null); setOpen(true) }} className="coral-btn coral-btn-primary">
              <Plus size={15} />
              Add employee
            </button>
          )
        }
      />

      <ErrorNotice message={error} onRetry={load} />
      <SuccessNotice message={notice} onDismiss={() => setNotice('')} />

      <section className="coral-sheet overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] px-5 py-3">
          <p className="fig text-xs text-[var(--color-muted)]">{rows.length} record{rows.length === 1 ? '' : 's'}</p>
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search employees</span>
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-subtle)]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, code, or email" className="coral-input pl-9" />
          </label>
        </div>

        {loading ? (
          <LoadingRows />
        ) : rows.length ? (
          <div className="overflow-x-auto">
            <table className="coral-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Department</th>
                  <th>Role</th>
                  <th className="text-right">Salary</th>
                  <th>Status</th>
                  <th>Joined</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <p className="font-medium text-[var(--color-ink)]">{emp.full_name}</p>
                      <p className="text-xs text-[var(--color-muted)]">{emp.email}</p>
                    </td>
                    <td className="fig">{emp.employee_code}</td>
                    <td>{deptName(emp.department_id)}</td>
                    <td className="capitalize">{emp.role}</td>
                    <td className="fig text-right">{emp.salary != null ? inrShort(emp.salary) : '—'}</td>
                    <td><StatusStamp status={emp.employment_status} /></td>
                    <td className="fig">{fmtDate(emp.joining_date)}</td>
                    {isAdmin && (
                      <td className="whitespace-nowrap">
                        <div className="flex gap-2">
                          <button type="button" onClick={() => { setEditing(emp); setOpen(true) }} className="coral-btn coral-btn-secondary min-h-8 px-2.5 text-xs">
                            Edit
                          </button>
                          {emp.employment_status === 'active' && (
                            <button type="button" onClick={() => deactivate(emp)} className="coral-btn coral-btn-danger min-h-8 px-2.5 text-xs">
                              Deactivate
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No employees found"
            description={isAdmin ? 'Add employees or clear your search filter.' : 'No staff are assigned to your department yet.'}
          />
        )}
      </section>

      <CoralDialog
        open={open}
        title={editing ? 'Edit employee' : 'Add employee'}
        description="Changes are saved directly to PostgreSQL."
        onClose={() => { setOpen(false); setEditing(null) }}
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <input name="full_name" defaultValue={editing?.full_name || ''} required minLength={2} className="coral-input" />
            </Field>
            <Field label="Work email">
              <input name="email" type="email" defaultValue={editing?.email || ''} required className="coral-input" />
            </Field>
            {!editing && (
              <Field label="Employee code (optional)">
                <input name="employee_code" placeholder="Auto-generated if blank" className="coral-input" />
              </Field>
            )}
            <Field label="Phone">
              <input name="phone" defaultValue={editing?.phone || ''} className="coral-input" />
            </Field>
            <Field label="Designation">
              <input name="designation" defaultValue={editing?.designation || ''} className="coral-input" />
            </Field>
            <Field label="Department">
              <select name="department_id" defaultValue={editing?.department_id || ''} className="coral-select">
                <option value="">Unassigned</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </Field>
            <Field label="Role">
              <select name="role" defaultValue={editing?.role || 'employee'} className="coral-select">
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="administrator">Administrator</option>
              </select>
            </Field>
            <Field label="Status">
              <select name="employment_status" defaultValue={editing?.employment_status || 'active'} className="coral-select">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="resigned">Resigned</option>
              </select>
            </Field>
            <Field label="Monthly salary (INR)">
              <input name="salary" type="number" min="0" step="0.01" defaultValue={editing?.salary ?? ''} className="coral-input fig" />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setOpen(false); setEditing(null) }} className="coral-btn coral-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="coral-btn coral-btn-primary">{saving ? 'Saving…' : 'Save employee'}</button>
          </div>
        </form>
      </CoralDialog>
    </div>
  )
}

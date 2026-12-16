import { useCallback, useEffect, useState } from 'react'
import { Download, Plus } from 'lucide-react'
import api from '../../services/api.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatApiError } from '../../utils/apiError.js'
import { downloadManagerPdf } from '../../utils/managerPdf.js'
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
  inr,
} from '../../components/ui/LedgerUI.jsx'

export default function LivePayroll({ role, personalOnly = false }) {
  const { user } = useAuth()
  const isAdmin = role === 'administrator' && !personalOnly
  const showEmployeeCol = !personalOnly && (isAdmin || role === 'manager')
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
      const [payRes, empRes] = await Promise.all([
        api.get('/payroll/'),
        showEmployeeCol ? api.get('/employees/').catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      ])
      const allPay = Array.isArray(payRes.data) ? payRes.data : []
      setRows(personalOnly && user?.id ? allPay.filter((r) => r.employee_id === user.id) : allPay)
      setEmployees(Array.isArray(empRes.data) ? empRes.data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load payroll records.'))
    } finally {
      setLoading(false)
    }
  }, [personalOnly, showEmployeeCol, user?.id])

  useEffect(() => {
    load()
  }, [load])

  const empName = (id) => employees.find((e) => e.id === id)?.full_name || id.slice(0, 8)

  const submit = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const payload = {
      employee_id: String(f.get('employee_id')),
      pay_period_start: String(f.get('pay_period_start')),
      pay_period_end: String(f.get('pay_period_end')),
      basic_salary: Number(f.get('basic_salary') || 0),
      allowances: Number(f.get('allowances') || 0),
      deductions: Number(f.get('deductions') || 0),
      payment_status: String(f.get('payment_status') || 'pending'),
      payment_date: String(f.get('payment_date') || '') || null,
    }
    setSaving(true)
    setError('')
    try {
      await api.post('/payroll/', payload)
      setOpen(false)
      setNotice('Payroll entry created.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not create payroll entry.'))
    } finally {
      setSaving(false)
    }
  }

  const updateStatus = async (record, status) => {
    setError('')
    try {
      await api.put(`/payroll/${record.id}`, {
        payment_status: status,
        payment_date: status === 'paid' ? new Date().toISOString().slice(0, 10) : record.payment_date,
      })
      setNotice(`Payroll marked ${status}.`)
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not update payroll status.'))
    }
  }

  const remove = async (record) => {
    if (!window.confirm('Delete this payroll entry permanently?')) return
    setError('')
    try {
      await api.delete(`/payroll/${record.id}`)
      setNotice('Payroll entry deleted.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not delete payroll entry.'))
    }
  }

  const exportSlip = (record) => {
    downloadManagerPdf(
      `Payslip ${record.pay_period_start} to ${record.pay_period_end}`,
      [
        `Record ID: ${record.id}`,
        `Basic salary: ${inr(record.basic_salary)}`,
        `Allowances: ${inr(record.allowances || 0)}`,
        `Deductions: ${inr(record.deductions || 0)}`,
        `Net salary: ${inr(record.net_salary)}`,
        `Status: ${record.payment_status}`,
        `Payment date: ${record.payment_date || 'Not recorded'}`,
      ],
      `payslip-${record.pay_period_start}.pdf`,
      'Live payroll ledger record',
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={personalOnly || role === 'employee' ? 'Payslips' : 'Payroll'}
        description={isAdmin ? 'Issue and settle employee payroll runs.' : 'View salary periods and download INR payslip PDFs.'}
        actions={
          isAdmin && (
            <button type="button" onClick={() => setOpen(true)} className="coral-btn coral-btn-primary">
              <Plus size={15} />
              Create payroll run
            </button>
          )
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
                  {showEmployeeCol && <th>Employee</th>}
                  <th>Period</th>
                  <th className="text-right">Basic</th>
                  <th className="text-right">Allowances</th>
                  <th className="text-right">Deductions</th>
                  <th className="text-right">Net salary</th>
                  <th>Status</th>
                  <th>Paid on</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    {showEmployeeCol && <td className="font-medium text-[var(--color-ink)]">{empName(r.employee_id)}</td>}
                    <td className="fig whitespace-nowrap">{fmtDate(r.pay_period_start)} to {fmtDate(r.pay_period_end)}</td>
                    <td className="fig text-right">{inr(r.basic_salary)}</td>
                    <td className="fig text-right">{inr(r.allowances || 0)}</td>
                    <td className="fig text-right">{inr(r.deductions || 0)}</td>
                    <td className="fig text-right font-medium text-[var(--color-ink)]">{inr(r.net_salary)}</td>
                    <td><StatusStamp status={r.payment_status} /></td>
                    <td className="fig">{fmtDate(r.payment_date)}</td>
                    <td className="whitespace-nowrap">
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => exportSlip(r)} className="coral-btn coral-btn-secondary min-h-8 px-2 text-xs" aria-label="Download payslip PDF">
                          <Download size={13} />
                          PDF
                        </button>
                        {isAdmin && r.payment_status === 'pending' && (
                          <button type="button" onClick={() => updateStatus(r, 'paid')} className="coral-btn coral-btn-secondary min-h-8 px-2 text-xs">
                            Mark paid
                          </button>
                        )}
                        {isAdmin && (
                          <button type="button" onClick={() => remove(r)} className="coral-btn coral-btn-danger min-h-8 px-2 text-xs">
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No payroll records yet"
            description={isAdmin ? 'Create a payroll entry for an active employee.' : 'No payslips have been issued yet.'}
          />
        )}
      </section>

      <CoralDialog open={open} title="Create payroll entry" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Employee">
            <select name="employee_id" required className="coral-select">
              <option value="">Select employee</option>
              {employees.filter((e) => e.employment_status === 'active').map((e) => (
                <option key={e.id} value={e.id}>{e.full_name} ({e.employee_code})</option>
              ))}
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Period start"><input name="pay_period_start" type="date" required className="coral-input fig" /></Field>
            <Field label="Period end"><input name="pay_period_end" type="date" required className="coral-input fig" /></Field>
            <Field label="Basic salary (INR)"><input name="basic_salary" type="number" min="0" step="0.01" required className="coral-input fig" /></Field>
            <Field label="Allowances (INR)"><input name="allowances" type="number" min="0" step="0.01" defaultValue="0" className="coral-input fig" /></Field>
            <Field label="Deductions (INR)"><input name="deductions" type="number" min="0" step="0.01" defaultValue="0" className="coral-input fig" /></Field>
            <Field label="Status">
              <select name="payment_status" defaultValue="pending" className="coral-select">
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </Field>
            <Field label="Payment date (optional)"><input name="payment_date" type="date" className="coral-input fig" /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="coral-btn coral-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="coral-btn coral-btn-primary">{saving ? 'Saving…' : 'Save payroll'}</button>
          </div>
        </form>
      </CoralDialog>
    </div>
  )
}

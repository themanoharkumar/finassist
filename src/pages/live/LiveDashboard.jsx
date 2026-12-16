import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, RefreshCw } from 'lucide-react'
import api from '../../services/api.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatApiError } from '../../utils/apiError.js'
import {
  EmptyState,
  ErrorNotice,
  LoadingRows,
  PageHeader,
  StatLedger,
  StatusStamp,
  SuccessNotice,
  fmtDate,
  inrShort,
} from '../../components/ui/LedgerUI.jsx'

export default function LiveDashboard({ role }) {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busyCheck, setBusyCheck] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [dashRes, annRes] = await Promise.all([
        api.get(`/dashboard/${role === 'administrator' ? 'admin' : role}`),
        api.get('/announcements/').catch(() => ({ data: [] })),
      ])
      setData(dashRes.data)
      setAnnouncements(Array.isArray(annRes.data) ? annRes.data.slice(0, 5) : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load dashboard summary.'))
    } finally {
      setLoading(false)
    }
  }, [role])

  useEffect(() => {
    load()
  }, [load])

  const handleAttendance = async (action) => {
    setBusyCheck(true)
    setFeedback('')
    setError('')
    try {
      await api.post(`/attendance/${action}`)
      setFeedback(action === 'check-in' ? 'Checked in for today.' : 'Checked out for today.')
    } catch (err) {
      setError(formatApiError(err, `Could not complete ${action}.`))
    } finally {
      setBusyCheck(false)
    }
  }

  const statItems = () => {
    if (!data) return []
    if (role === 'administrator') {
      return [
        { label: 'Active employees', value: String(data.total_employees ?? 0), note: `${data.total_departments ?? 0} departments` },
        { label: 'Monthly payroll', value: inrShort(data.monthly_payroll), note: `Paid ${inrShort(data.payroll_by_status?.paid)}` },
        { label: 'Pending payroll', value: inrShort(data.payroll_by_status?.pending), note: `Cancelled ${inrShort(data.payroll_by_status?.cancelled)}` },
        { label: 'Monthly expenses', value: inrShort(data.monthly_expenses), note: `${data.month}/${data.year}` },
      ]
    }
    if (role === 'manager') {
      return [
        { label: 'Team headcount', value: String(data.employee_count ?? 0), note: data.department?.name || 'No department assigned' },
        { label: 'Team payroll', value: inrShort(data.monthly_payroll), note: `Paid ${inrShort(data.payroll_by_status?.paid)}` },
        { label: 'Pending payroll', value: inrShort(data.payroll_by_status?.pending), note: `${data.month}/${data.year}` },
        { label: 'Your expenses', value: inrShort(data.monthly_expenses), note: 'Recorded this month' },
      ]
    }
    const latest = data.recent_payroll?.[0]
    return [
      { label: 'Employee code', value: data.employee?.employee_code || '—', note: data.employee?.designation || 'Staff member' },
      { label: 'Department', value: data.employee?.department || 'Unassigned', note: data.employee?.employment_status || 'active' },
      { label: 'Latest net pay', value: latest ? inrShort(latest.net_salary) : '—', note: latest ? latest.payment_status : 'No payroll yet' },
      { label: 'Recent payslips', value: String(data.recent_payroll?.length ?? 0), note: 'Last 6 periods' },
    ]
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Overview for ${user?.name || role}`}
        description="Live records from your organization database, scoped to your account role."
        actions={
          <>
            <button type="button" onClick={() => handleAttendance('check-in')} disabled={busyCheck} className="coral-btn coral-btn-secondary">
              Check in
            </button>
            <button type="button" onClick={() => handleAttendance('check-out')} disabled={busyCheck} className="coral-btn coral-btn-secondary">
              Check out
            </button>
            <button type="button" onClick={load} disabled={loading} className="coral-btn coral-btn-ghost" aria-label="Refresh overview">
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </>
        }
      />

      <ErrorNotice message={error} onRetry={load} />
      <SuccessNotice message={feedback} onDismiss={() => setFeedback('')} />

      {loading && !data ? (
        <div className="coral-sheet"><LoadingRows rows={3} /></div>
      ) : data ? (
        <>
          <StatLedger items={statItems()} />

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section className="coral-sheet overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--color-rule)] px-5 py-3.5">
                <h2 className="text-base font-semibold text-[var(--color-ink)]">
                  {role === 'employee' ? 'Recent payslips' : role === 'administrator' ? 'Headcount by department' : 'Quick workspace links'}
                </h2>
                <Link
                  to={`/${role}/${role === 'employee' ? 'payslips' : role === 'administrator' ? 'departments' : 'employees'}`}
                  className="text-xs font-medium text-[var(--color-muted)] underline underline-offset-4 hover:text-[var(--color-ink)]"
                >
                  Open full view
                </Link>
              </div>

              {role === 'employee' ? (
                data.recent_payroll?.length ? (
                  <div className="overflow-x-auto">
                    <table className="coral-table">
                      <thead>
                        <tr>
                          <th>Period</th>
                          <th>Net salary</th>
                          <th>Status</th>
                          <th>Payment date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recent_payroll.map((p) => (
                          <tr key={p.id}>
                            <td className="fig">{fmtDate(p.pay_period_start)} to {fmtDate(p.pay_period_end)}</td>
                            <td className="fig font-medium text-[var(--color-ink)]">{inrShort(p.net_salary)}</td>
                            <td><StatusStamp status={p.payment_status} /></td>
                            <td className="fig">{fmtDate(p.payment_date)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState
                    title="No payroll records yet"
                    description="Payslips issued by your administrator will appear here automatically."
                  />
                )
              ) : role === 'administrator' ? (
                data.employees_by_department?.length ? (
                  <div className="overflow-x-auto">
                    <table className="coral-table">
                      <thead>
                        <tr>
                          <th>Department</th>
                          <th className="text-right">Active employees</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.employees_by_department.map((row) => (
                          <tr key={row.department}>
                            <td className="font-medium text-[var(--color-ink)]">{row.department}</td>
                            <td className="fig text-right">{row.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState
                    title="No departments configured"
                    description="Create departments first so staff, payroll, and manager permissions can be scoped cleanly."
                    action={<Link to="/administrator/departments" className="coral-btn coral-btn-primary">Create department</Link>}
                  />
                )
              ) : (
                <div className="divide-y divide-[var(--color-rule)]">
                  {[
                    ['Team roster', 'employees', 'Inspect employees in your assigned department.'],
                    ['Attendance and leaves', 'attendance', 'Review pending leave requests and daily check-ins.'],
                    ['Employee queries', 'queries', 'Reply to payroll and policy questions from staff.'],
                    ['Financial reports', 'reports', 'Download computed CSV summaries for the year.'],
                  ].map(([label, path, desc]) => (
                    <Link
                      key={path}
                      to={`/manager/${path}`}
                      className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[var(--color-paper)]"
                    >
                      <div>
                        <p className="text-sm font-medium text-[var(--color-ink)]">{label}</p>
                        <p className="text-xs text-[var(--color-muted)]">{desc}</p>
                      </div>
                      <ArrowRight size={15} className="shrink-0 text-[var(--color-muted)]" />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="coral-sheet overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--color-rule)] px-5 py-3.5">
                <h2 className="text-base font-semibold text-[var(--color-ink)]">Company notices</h2>
                <Link to={`/${role}/assistant`} className="text-xs font-medium text-[var(--color-accent-text)] underline underline-offset-4">
                  Ask AI assistant
                </Link>
              </div>
              {announcements.length ? (
                <div className="divide-y divide-[var(--color-rule)]">
                  {announcements.map((a) => (
                    <article key={a.id} className="px-5 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-sm font-semibold text-[var(--color-ink)]">{a.title}</h3>
                        <StatusStamp status={a.priority} />
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">{a.description}</p>
                      <p className="mt-2 text-xs text-[var(--color-subtle)]">{fmtDate(a.created_at)}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No announcements yet"
                  description={role === 'administrator' ? 'Publish company notices from Settings.' : 'Updates from leadership will appear here.'}
                  action={role === 'administrator' ? <Link to="/administrator/settings" className="coral-btn coral-btn-secondary">Open settings</Link> : null}
                />
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  )
}

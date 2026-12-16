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
  StatLedger,
  StatusStamp,
  SuccessNotice,
  fmtDate,
} from '../../components/ui/LedgerUI.jsx'

export default function LiveAttendance({ role }) {
  const { user } = useAuth()
  const canReview = role === 'administrator' || role === 'manager'
  const [summary, setSummary] = useState(null)
  const [attendance, setAttendance] = useState([])
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [sumRes, attRes, lvRes] = await Promise.all([
        api.get('/attendance/summary'),
        api.get('/attendance/'),
        api.get('/leaves/'),
      ])
      setSummary(sumRes.data)
      setAttendance(Array.isArray(attRes.data) ? attRes.data : [])
      setLeaves(Array.isArray(lvRes.data) ? lvRes.data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load attendance and leaves.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const punch = async (action) => {
    setBusy(true)
    setError('')
    try {
      await api.post(`/attendance/${action}`)
      setNotice(action === 'check-in' ? 'Checked in successfully.' : 'Checked out successfully.')
      await load()
    } catch (err) {
      setError(formatApiError(err, `Could not ${action}.`))
    } finally {
      setBusy(false)
    }
  }

  const submitLeave = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      await api.post('/leaves/', {
        leave_type: String(f.get('leave_type')),
        start_date: String(f.get('start_date')),
        end_date: String(f.get('end_date')),
        reason: String(f.get('reason') || '').trim(),
      })
      setLeaveOpen(false)
      setNotice('Leave request submitted.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not submit leave request.'))
    } finally {
      setBusy(false)
    }
  }

  const decideLeave = async (id, action) => {
    setError('')
    try {
      await api.patch(`/leaves/${id}/${action}`)
      setNotice(`Leave request ${action}d.`)
      await load()
    } catch (err) {
      setError(formatApiError(err, `Could not ${action} leave.`))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance & leaves"
        description="Daily check-in ledger and leave request queue."
        actions={
          <>
            <button type="button" onClick={() => punch('check-in')} disabled={busy} className="coral-btn coral-btn-secondary">Check in</button>
            <button type="button" onClick={() => punch('check-out')} disabled={busy} className="coral-btn coral-btn-secondary">Check out</button>
            <button type="button" onClick={() => setLeaveOpen(true)} className="coral-btn coral-btn-primary">
              <Plus size={15} />
              Apply for leave
            </button>
          </>
        }
      />

      <ErrorNotice message={error} onRetry={load} />
      <SuccessNotice message={notice} onDismiss={() => setNotice('')} />

      {summary && (
        <StatLedger
          items={[
            { label: 'Present days', value: String(summary.present ?? 0), note: `${summary.month}/${summary.year}` },
            { label: 'Late / half day', value: String((summary.late ?? 0) + (summary.half_day ?? 0)) },
            { label: 'Absent', value: String(summary.absent ?? 0) },
            { label: 'Pending leaves', value: String(leaves.filter((l) => l.status === 'pending').length) },
          ]}
        />
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="coral-sheet overflow-hidden">
          <div className="border-b border-[var(--color-rule)] px-5 py-3.5">
            <h2 className="text-base font-semibold text-[var(--color-ink)]">Attendance log</h2>
          </div>
          {loading ? (
            <LoadingRows />
          ) : attendance.length ? (
            <div className="overflow-x-auto">
              <table className="coral-table">
                <thead>
                  <tr>
                    {canReview && <th>Employee</th>}
                    <th>Date</th>
                    <th>Check in</th>
                    <th>Check out</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.map((a) => (
                    <tr key={a.id}>
                      {canReview && <td className="font-medium text-[var(--color-ink)]">{a.employee_name || '—'}</td>}
                      <td className="fig">{fmtDate(a.attendance_date)}</td>
                      <td className="fig">{a.check_in || '—'}</td>
                      <td className="fig">{a.check_out || '—'}</td>
                      <td><StatusStamp status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No attendance logged" description="Press Check in to record today’s attendance." />
          )}
        </section>

        <section className="coral-sheet overflow-hidden">
          <div className="border-b border-[var(--color-rule)] px-5 py-3.5">
            <h2 className="text-base font-semibold text-[var(--color-ink)]">Leave requests</h2>
          </div>
          {loading ? (
            <LoadingRows />
          ) : leaves.length ? (
            <div className="divide-y divide-[var(--color-rule)]">
              {leaves.map((l) => (
                <article key={l.id} className="space-y-2 px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[var(--color-ink)]">
                        {canReview ? `${l.employee_name} — ` : ''}<span className="capitalize">{l.leave_type} leave</span>
                      </p>
                      <p className="fig text-xs text-[var(--color-muted)]">{fmtDate(l.start_date)} to {fmtDate(l.end_date)}</p>
                    </div>
                    <StatusStamp status={l.status} />
                  </div>
                  <p className="text-sm text-[var(--color-ink-2)]">{l.reason}</p>
                  {canReview && l.status === 'pending' && !(role === 'manager' && l.employee_id === user?.id) && (
                    <div className="flex gap-2 pt-1">
                      <button type="button" onClick={() => decideLeave(l.id, 'approve')} className="coral-btn coral-btn-secondary min-h-8 px-3 text-xs">Approve</button>
                      <button type="button" onClick={() => decideLeave(l.id, 'reject')} className="coral-btn coral-btn-danger min-h-8 px-3 text-xs">Reject</button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="No leave requests" description="Submit a request to track approvals here." />
          )}
        </section>
      </div>

      <CoralDialog open={leaveOpen} title="Apply for leave" onClose={() => setLeaveOpen(false)}>
        <form onSubmit={submitLeave} className="space-y-4">
          <Field label="Leave type">
            <select name="leave_type" className="coral-select">
              <option value="casual">Casual</option>
              <option value="sick">Sick</option>
              <option value="earned">Earned</option>
              <option value="emergency">Emergency</option>
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date"><input name="start_date" type="date" required className="coral-input fig" /></Field>
            <Field label="End date"><input name="end_date" type="date" required className="coral-input fig" /></Field>
          </div>
          <Field label="Reason"><textarea name="reason" required minLength={3} className="coral-textarea" /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setLeaveOpen(false)} className="coral-btn coral-btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="coral-btn coral-btn-primary">{busy ? 'Submitting…' : 'Submit request'}</button>
          </div>
        </form>
      </CoralDialog>
    </div>
  )
}

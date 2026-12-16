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
} from '../../components/ui/LedgerUI.jsx'

export default function LiveQueries({ role }) {
  const canReply = role === 'administrator' || role === 'manager'
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [open, setOpen] = useState(false)
  const [replying, setReplying] = useState(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/queries/')
      setRows(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load queries.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const submitQuery = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setSaving(true)
    setError('')
    try {
      await api.post('/queries/', {
        subject: String(f.get('subject') || '').trim(),
        category: String(f.get('category') || 'payroll'),
        priority: String(f.get('priority') || 'normal'),
        message: String(f.get('message') || '').trim(),
      })
      setOpen(false)
      setNotice('Query submitted.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not submit query.'))
    } finally {
      setSaving(false)
    }
  }

  const submitReply = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setSaving(true)
    setError('')
    try {
      await api.patch(`/queries/${replying.id}/reply`, {
        reply: String(f.get('reply') || '').trim(),
        status: String(f.get('status') || 'resolved'),
      })
      setReplying(null)
      setNotice('Reply posted.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not post reply.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Queries"
        description={canReply ? 'Respond to payroll, reimbursement, and policy questions.' : 'Ask HR or finance about payroll, deductions, or policy.'}
        actions={
          <button type="button" onClick={() => setOpen(true)} className="coral-btn coral-btn-primary">
            <Plus size={15} />
            Submit query
          </button>
        }
      />
      <ErrorNotice message={error} onRetry={load} />
      <SuccessNotice message={notice} onDismiss={() => setNotice('')} />

      <section className="coral-sheet overflow-hidden">
        {loading ? (
          <LoadingRows />
        ) : rows.length ? (
          <div className="divide-y divide-[var(--color-rule)]">
            {rows.map((q) => (
              <article key={q.id} className="space-y-2.5 px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--color-ink)]">{q.subject}</h2>
                    <p className="text-xs text-[var(--color-muted)]">
                      {q.employee_name || 'Employee'} on {fmtDate(q.created_at)}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <StatusStamp status={q.category} />
                    <StatusStamp status={q.status} />
                  </div>
                </div>
                <p className="text-sm text-[var(--color-ink-2)]">{q.message}</p>
                {q.reply && (
                  <div className="rounded-md border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-3 text-sm text-[var(--color-ink-2)]">
                    <p className="text-xs font-medium text-[var(--color-muted)]">Response ({fmtDate(q.answered_at)})</p>
                    <p className="mt-1">{q.reply}</p>
                  </div>
                )}
                {canReply && (
                  <button type="button" onClick={() => setReplying(q)} className="coral-btn coral-btn-secondary min-h-8 px-3 text-xs">
                    {q.reply ? 'Update reply' : 'Reply'}
                  </button>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No queries yet" description="Questions submitted by staff will appear here." />
        )}
      </section>

      <CoralDialog open={open} title="Submit query" onClose={() => setOpen(false)}>
        <form onSubmit={submitQuery} className="space-y-4">
          <Field label="Subject"><input name="subject" required minLength={3} maxLength={200} className="coral-input" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category">
              <select name="category" className="coral-select">
                <option value="payroll">Payroll</option>
                <option value="expenses">Expenses</option>
                <option value="attendance">Attendance</option>
                <option value="policy">Policy</option>
              </select>
            </Field>
            <Field label="Priority">
              <select name="priority" defaultValue="normal" className="coral-select">
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </Field>
          </div>
          <Field label="Message"><textarea name="message" required minLength={5} className="coral-textarea" /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="coral-btn coral-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="coral-btn coral-btn-primary">{saving ? 'Submitting…' : 'Send query'}</button>
          </div>
        </form>
      </CoralDialog>

      <CoralDialog open={Boolean(replying)} title="Reply to query" description={replying?.subject} onClose={() => setReplying(null)}>
        <form onSubmit={submitReply} className="space-y-4">
          <Field label="Reply"><textarea name="reply" defaultValue={replying?.reply || ''} required minLength={2} className="coral-textarea" /></Field>
          <Field label="Status">
            <select name="status" defaultValue="resolved" className="coral-select">
              <option value="in_review">In review</option>
              <option value="resolved">Resolved</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReplying(null)} className="coral-btn coral-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="coral-btn coral-btn-primary">{saving ? 'Saving…' : 'Post reply'}</button>
          </div>
        </form>
      </CoralDialog>
    </div>
  )
}

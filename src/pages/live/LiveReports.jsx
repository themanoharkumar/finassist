import { useCallback, useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import api from '../../services/api.js'
import { formatApiError, formatBlobApiError } from '../../utils/apiError.js'
import {
  EmptyState,
  ErrorNotice,
  LoadingRows,
  PageHeader,
  StatLedger,
  inr,
  inrShort,
} from '../../components/ui/LedgerUI.jsx'

export default function LiveReports() {
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data: summary } = await api.get('/reports/summary', { params: { year } })
      setData(summary)
    } catch (err) {
      setError(formatApiError(err, 'Could not generate report summary.'))
    } finally {
      setLoading(false)
    }
  }, [year])

  useEffect(() => {
    load()
  }, [load])

  const exportCsv = async () => {
    setError('')
    try {
      const res = await api.get('/reports/export/csv', { params: { year }, responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `expenses-${year}.csv`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setError(await formatBlobApiError(err, 'Could not export CSV.'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial reports"
        description="Live annual aggregations calculated directly from PostgreSQL."
        actions={
          <>
            <select aria-label="Report year" value={year} onChange={(e) => setYear(Number(e.target.value))} className="coral-select w-28 fig">
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <button type="button" onClick={exportCsv} className="coral-btn coral-btn-primary">
              <Download size={15} />
              Export expenses CSV
            </button>
          </>
        }
      />
      <ErrorNotice message={error} onRetry={load} />

      {loading && !data ? (
        <div className="coral-sheet"><LoadingRows /></div>
      ) : data ? (
        <>
          <StatLedger
            items={[
              { label: 'Annual expenses', value: inrShort(data.total_expenses), note: `Year ${data.year}` },
              { label: 'Active payroll', value: inrShort(data.total_active_payroll), note: `Paid ${inrShort(data.payroll_by_status?.paid)}` },
              { label: 'Project budgets', value: inrShort(data.project_budget_total), note: `${data.project_count} projects` },
              { label: 'Open work items', value: String(data.open_tasks ?? 0), note: `${data.pending_leaves ?? 0} pending leaves` },
            ]}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="coral-sheet overflow-hidden">
              <div className="border-b border-[var(--color-rule)] px-5 py-3.5">
                <h2 className="text-base font-semibold text-[var(--color-ink)]">Expenses by category</h2>
              </div>
              {data.expenses_by_category?.length ? (
                <table className="coral-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th className="text-right">Total (INR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.expenses_by_category.map((row) => (
                      <tr key={row.category}>
                        <td className="font-medium text-[var(--color-ink)]">{row.category}</td>
                        <td className="fig text-right">{inr(row.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <EmptyState title="No expenses in this year" description="Recorded expenses will aggregate automatically here." />
              )}
            </section>

            <section className="coral-sheet overflow-hidden">
              <div className="border-b border-[var(--color-rule)] px-5 py-3.5">
                <h2 className="text-base font-semibold text-[var(--color-ink)]">Payroll by status</h2>
              </div>
              <table className="coral-table">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th className="text-right">Total (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  {['paid', 'pending', 'cancelled'].map((key) => (
                    <tr key={key}>
                      <td className="capitalize font-medium text-[var(--color-ink)]">{key}</td>
                      <td className="fig text-right">{inr(data.payroll_by_status?.[key] || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </>
      ) : null}
    </div>
  )
}

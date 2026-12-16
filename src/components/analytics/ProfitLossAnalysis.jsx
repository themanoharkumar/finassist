import { ArrowDownRight, ArrowUpRight, Scale } from 'lucide-react'
import { formatINR } from '../../utils/formatters.js'

export default function ProfitLossAnalysis({ summary, periodLabel }) {
  const rows = [
    { label: 'Total revenue', amount: summary.revenue, tone: 'text-slate-800' },
    { label: 'Total expenses', amount: -summary.expenses, tone: 'text-rose-600' },
    { label: 'Net profit / (loss)', amount: summary.netProfit, tone: summary.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700', total: true },
  ]
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100/60"><div className="flex items-start justify-between gap-2"><div><h2 className="font-semibold text-slate-900">Profit &amp; loss analysis</h2><p className="mt-1 text-xs text-slate-500">Calculated from the selected monthly sample · {periodLabel}</p></div><span className="grid size-9 place-items-center rounded-xl bg-slate-100 text-slate-600"><Scale size={17} /></span></div><div className="mt-5 space-y-1">{rows.map((row) => <div key={row.label} className={`flex items-center justify-between gap-3 py-3 ${row.total ? 'mt-2 border-t border-slate-200' : 'border-b border-slate-100'}`}><span className={`text-sm ${row.total ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>{row.label}</span><span className={`text-sm font-semibold tabular-nums ${row.tone}`}>{row.amount < 0 ? '−' : ''}{formatINR(Math.abs(row.amount))}</span></div>)}</div><div className={`mt-4 rounded-xl p-3 ${summary.netProfit >= 0 ? 'bg-emerald-50' : 'bg-rose-50'}`}><div className="flex items-center justify-between"><span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${summary.netProfit >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>{summary.netProfit >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}{summary.netProfit >= 0 ? 'Positive net result' : 'Net loss'}</span><span className={`text-sm font-bold ${summary.netProfit >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>{summary.profitMargin.toFixed(1)}% margin</span></div></div></section>
}

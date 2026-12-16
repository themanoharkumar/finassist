import { Activity, Landmark, Percent, WalletCards } from 'lucide-react'

const ratioCards = [
  { key: 'currentRatio', title: 'Current Ratio', formula: 'Current assets ÷ current liabilities', icon: WalletCards, format: (value) => `${value.toFixed(2)}×`, good: (value) => value >= 1.5 },
  { key: 'debtToEquity', title: 'Debt-to-Equity', formula: 'Total debt ÷ shareholders’ equity', icon: Landmark, format: (value) => `${value.toFixed(2)}×`, good: (value) => value <= 1 },
  { key: 'returnOnEquity', title: 'Return on Equity (ROE)', formula: 'Net profit ÷ shareholders’ equity', icon: Percent, format: (value) => `${value.toFixed(1)}%`, good: (value) => value >= 15 },
]

export default function FinancialRatios({ ratios, financialYear }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100/60"><div className="mb-4 flex items-start gap-3"><span className="grid size-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Activity size={17} /></span><div><h2 className="font-semibold text-slate-900">Financial health ratios</h2><p className="mt-1 text-xs text-slate-500">Illustrative balance sheet metrics · {financialYear}</p></div></div><div className="space-y-3">{ratioCards.map(({ key, title, formula, icon: Icon, format, good }) => {
    const value = ratios[key]
    const healthy = value !== null && good(value)
    return <article key={key} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${healthy ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}><Icon size={17} /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{title}</p><p className="mt-0.5 truncate text-[11px] text-slate-400">{formula}</p></div><div className="text-right"><p className={`text-base font-bold tabular-nums ${healthy ? 'text-emerald-700' : 'text-amber-700'}`}>{value === null ? '—' : format(value)}</p><p className={`text-[10px] font-medium ${healthy ? 'text-emerald-600' : 'text-amber-600'}`}>{value === null ? 'No data' : healthy ? 'Healthy range' : 'Review'}</p></div></article>
  })}</div><p className="mt-3 text-[10px] leading-4 text-slate-400">Ratio status uses simple illustrative thresholds and is not a credit or investment assessment.</p></section>
}

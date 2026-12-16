import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'

export default function AnalyticsKpiCard({ title, value, helper, icon: Icon, sentiment = 'neutral' }) {
  const tone = sentiment === 'positive' ? 'bg-emerald-50 text-emerald-700' : sentiment === 'negative' ? 'bg-rose-50 text-rose-700' : 'bg-indigo-50 text-indigo-700'
  const TrendIcon = sentiment === 'positive' ? ArrowUpRight : sentiment === 'negative' ? ArrowDownRight : Minus
  return <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-100/60 sm:p-5"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-medium text-slate-500 sm:text-sm">{title}</p><p className={`mt-3 text-2xl font-bold tracking-tight ${sentiment === 'negative' ? 'text-rose-700' : 'text-slate-900'}`}>{value}</p></div><span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={19} /></span></div><p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><TrendIcon size={14} className={sentiment === 'positive' ? 'text-emerald-600' : sentiment === 'negative' ? 'text-rose-600' : 'text-slate-400'} />{helper}</p></article>
}

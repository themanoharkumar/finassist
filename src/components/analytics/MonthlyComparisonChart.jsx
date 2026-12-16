import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatINR, formatINRCompact } from '../../utils/formatters.js'

export default function MonthlyComparisonChart({ data, financialYear }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100/60">
    <div className="mb-5"><h2 className="font-semibold text-slate-900">Monthly revenue &amp; expenses</h2><p className="mt-1 text-xs text-slate-500">Monthly totals · {financialYear}</p></div>
    {data.length ? <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={5}><CartesianGrid stroke="#eef2f7" vertical={false} /><XAxis dataKey="chartLabel" interval={data.length > 18 ? 2 : 0} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={formatINRCompact} /><Tooltip formatter={(value, name) => [formatINR(value), name]} contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }} /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} /><Bar dataKey="revenue" name="Revenue" fill="#4f46e5" radius={[5, 5, 0, 0]} maxBarSize={24} /><Bar dataKey="expenses" name="Expenses" fill="#f59e0b" radius={[5, 5, 0, 0]} maxBarSize={24} /></BarChart></ResponsiveContainer></div> : <div className="grid h-72 place-items-center rounded-xl bg-slate-50 text-sm text-slate-400">No monthly data in this date range.</div>}
  </section>
}

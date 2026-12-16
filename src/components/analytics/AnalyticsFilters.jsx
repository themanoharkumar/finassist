import { CalendarRange, Filter } from 'lucide-react'
import { financialYears } from '../../data/financialSampleData.js'

export default function AnalyticsFilters({ financialYear, fromDate, toDate, onFinancialYearChange, onFromDateChange, onToDateChange }) {
  return <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
    <div className="flex items-center gap-2 text-sm font-semibold text-slate-700"><span className="grid size-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Filter size={17} /></span>Analysis filters</div>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="text-xs font-medium text-slate-500">Financial year<select value={financialYear} onChange={(event) => onFinancialYearChange(event.target.value)} className="mt-1.5 block min-w-40 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50"><option value="All">All sample years</option>{financialYears.map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
      <label className="text-xs font-medium text-slate-500">From date<span className="relative mt-1.5 block"><CalendarRange size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="date" value={fromDate} max={toDate} onChange={(event) => onFromDateChange(event.target.value)} className="block w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-2 text-sm text-slate-800 outline-none focus:border-indigo-400" /></span></label>
      <label className="text-xs font-medium text-slate-500">To date<span className="relative mt-1.5 block"><CalendarRange size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="date" value={toDate} min={fromDate} onChange={(event) => onToDateChange(event.target.value)} className="block w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-2 text-sm text-slate-800 outline-none focus:border-indigo-400" /></span></label>
    </div>
  </section>
}

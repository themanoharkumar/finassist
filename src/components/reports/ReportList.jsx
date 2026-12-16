import { Eye, FileText, MoreHorizontal, Trash2 } from 'lucide-react'
import ReportStatusBadge from './ReportStatusBadge.jsx'

export default function ReportList({ items = [], selectedId, onSelect = () => {}, onPreview = () => {}, onDelete = () => {} }) {
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5"><div><h2 className="font-semibold text-slate-900">All documents</h2><p className="mt-0.5 text-xs text-slate-500">{items.length} {items.length === 1 ? 'report' : 'reports'} in your library</p></div><MoreHorizontal size={19} className="text-slate-400" /></div>
    {items.length === 0 ? <div className="px-5 py-14 text-center"><FileText size={28} className="mx-auto text-slate-300" /><p className="mt-3 text-sm font-medium text-slate-700">No reports match your filters</p><p className="mt-1 text-xs text-slate-400">Try a different search or category.</p></div> : <div className="divide-y divide-slate-100">{items.map((report) => <article key={report.id} onClick={() => onSelect(report.id)} className={`group flex cursor-pointer flex-col gap-3 px-4 py-4 transition hover:bg-slate-50/80 sm:flex-row sm:items-center sm:px-5 ${selectedId === report.id ? 'bg-indigo-50/50' : ''}`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600"><FileText size={19} /></span>
      <div className="min-w-0 flex-1"><button onClick={(event) => { event.stopPropagation(); onSelect(report.id) }} className="block max-w-full truncate text-left text-sm font-semibold text-slate-800 hover:text-indigo-700">{report.name}</button><div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400"><span>{report.size}</span><span aria-hidden="true">·</span><span>{report.uploadedAt}</span><span className="hidden sm:inline" aria-hidden="true">·</span><span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 sm:hidden">{report.category}</span></div></div>
      <span className="hidden max-w-36 truncate rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600 md:block">{report.category}</span>
      <ReportStatusBadge status={report.status} />
      <div className="flex items-center gap-1 self-end sm:self-auto"><button onClick={(event) => { event.stopPropagation(); onPreview(report) }} aria-label={`Preview ${report.name}`} title="Preview report" className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-indigo-600"><Eye size={17} /></button><button onClick={(event) => { event.stopPropagation(); onDelete(report) }} aria-label={`Delete ${report.name}`} title="Delete report" className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-rose-600"><Trash2 size={16} /></button></div>
    </article>)}</div>}
  </section>
}

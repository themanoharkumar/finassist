import { CalendarDays, Eye, FileText, HardDrive, Layers3, Sparkles, Trash2 } from 'lucide-react'
import ReportStatusBadge from './ReportStatusBadge.jsx'

export default function DocumentDetailsPanel({ document, onPreview = () => {}, onDelete = () => {} }) {
  if (!document) return <aside className="flex min-h-56 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 text-center"><div><FileText size={24} className="mx-auto text-slate-300" /><p className="mt-3 text-sm font-medium text-slate-700">No report selected</p><p className="mt-1 text-xs text-slate-400">Choose a document to view its details.</p></div></aside>
  return <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 xl:sticky xl:top-6">
    <div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600"><FileText size={20} /></span><div className="min-w-0 flex-1"><h2 className="break-words text-sm font-semibold leading-5 text-slate-900">{document.name}</h2><p className="mt-1 text-xs text-slate-400">Document details</p></div></div>
    <div className="mt-4"><ReportStatusBadge status={document.status} /></div>
    <dl className="mt-5 divide-y divide-slate-100 rounded-xl bg-slate-50 px-3"><Detail icon={Layers3} label="Category" value={document.category} /><Detail icon={HardDrive} label="File size" value={document.size} /><Detail icon={CalendarDays} label="Uploaded" value={document.uploadedAt} /><Detail icon={FileText} label="File type" value="PDF document" /></dl>
    <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3"><div className="flex items-center gap-2 text-xs font-semibold text-indigo-900"><Sparkles size={14} />Document intelligence</div><p className="mt-1.5 text-xs leading-5 text-indigo-900/70">This report will be available for search and source citations after the future RAG processing pipeline is connected.</p></div>
    <div className="mt-5 grid grid-cols-2 gap-2"><button onClick={() => onPreview(document)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"><Eye size={16} />Preview</button><button onClick={() => onDelete(document)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"><Trash2 size={16} />Delete</button></div>
  </aside>
}

function Detail({ icon: Icon, label, value }) {
  return <div className="flex items-center gap-2.5 py-3"><Icon size={15} className="shrink-0 text-slate-400" /><dt className="text-xs text-slate-500">{label}</dt><dd className="ml-auto max-w-[55%] truncate text-right text-xs font-medium text-slate-700" title={value}>{value}</dd></div>
}

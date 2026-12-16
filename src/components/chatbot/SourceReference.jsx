import { BookOpenText, ChevronDown, FileText } from 'lucide-react'
import { useState } from 'react'

export default function SourceReference({ sources = [] }) {
  const [open, setOpen] = useState(false)
  if (!sources.length) return null
  return <section className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white text-left">
    <button onClick={() => setOpen((value) => !value)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"><span className="flex items-center gap-2"><BookOpenText size={15} className="text-indigo-600" />Sources ({sources.length})</span><ChevronDown size={15} className={`transition-transform ${open ? 'rotate-180' : ''}`} /></button>
    {open && <div className="space-y-2 border-t border-slate-100 p-3">{sources.map((source, index) => <article key={`${source.report}-${source.page}-${index}`} className="rounded-lg bg-slate-50 p-3"><div className="flex items-center gap-2 text-xs font-semibold text-slate-700"><FileText size={14} className="text-indigo-500" />{source.report}<span className="ml-auto shrink-0 font-normal text-slate-400">Page {source.page}</span></div><p className="mt-2 text-xs leading-5 text-slate-500">"{source.excerpt}"</p></article>)}</div>}
  </section>
}

import { useState } from 'react'
import { BellRing, Paperclip } from 'lucide-react'
import { formatDate } from '../../utils/employeeFinance.js'

export default function EmployeeAttendanceNotices({ notices }) {
  const [readIds, setReadIds] = useState(() => new Set(notices.filter((notice) => notice.read).map((notice) => notice.id)))
  const [active, setActive] = useState(null)
  const unread = notices.filter((notice) => !readIds.has(notice.id)).length
  const markRead = (id) => setReadIds((current) => new Set(current).add(id))

  return <section className="rounded-3xl border border-white/75 bg-white/40 p-5 shadow-xl shadow-indigo-950/5 backdrop-blur-2xl sm:p-6">
    <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2"><BellRing className="text-indigo-600" size={19} /><div><h2 className="text-lg font-semibold">Company Notices &amp; Holiday Announcements</h2><p className="mt-1 text-xs text-slate-500">HR and company holiday updates · demo feed</p></div></div>{unread > 0 && <span className="rounded-full bg-rose-100 px-2.5 py-1 text-[10px] font-semibold text-rose-700">{unread} new</span>}</div>
    <div className="mt-4 space-y-3">{notices.map((notice) => {
      const isRead = readIds.has(notice.id)
      const statusDot = isRead ? 'bg-slate-300' : 'bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.6)]'
      const noticeTone = notice.priority === 'Important' ? 'border-violet-200 bg-violet-50/60' : 'border-white/80 bg-white/50'
      return <article key={notice.id} className={`rounded-2xl border p-4 ${noticeTone}`}>
        <div className="flex items-start gap-3"><span className={`mt-1 size-2 shrink-0 rounded-full ${statusDot}`} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold">{notice.title}</h3><span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[9px] text-indigo-700">{notice.priority}</span><span className="text-[9px] text-slate-500">{isRead ? 'Read' : 'Unread'}</span></div><p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">{notice.description}</p><p className="mt-2 text-[10px] text-slate-500">{notice.publishedBy} · {formatDate(notice.publishedAt, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })} · {notice.applicableTo}</p><p className="mt-1 text-[10px] text-slate-500">Applies: {notice.dateRange}</p></div><button onClick={() => { setActive(notice); markRead(notice.id) }} className="shrink-0 rounded-lg border border-white/80 bg-white/70 px-3 py-1.5 text-[10px] font-semibold text-indigo-700">Read notice</button></div>
      </article>
    })}</div>
    {active && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-3 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setActive(null) }}><article className="w-full max-w-xl rounded-3xl border border-white/60 bg-white/90 p-6 shadow-2xl backdrop-blur-2xl"><div className="flex items-start justify-between gap-3"><div><span className="text-[10px] font-bold uppercase tracking-wider text-violet-700">{active.priority} notice</span><h3 className="mt-1 text-xl font-bold">{active.title}</h3></div><button onClick={() => setActive(null)} className="rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-100">Close</button></div><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700">{active.description}</p><div className="mt-4 rounded-xl bg-slate-50/80 p-4 text-xs leading-6 text-slate-600"><p>Published by: {active.publishedBy}</p><p>Published: {formatDate(active.publishedAt, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</p><p>Applicable to: {active.applicableTo}</p><p>Holiday date / range: {active.dateRange}</p></div>{active.attachment && <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-indigo-700"><Paperclip size={14} />{active.attachment} · demo attachment</p>}</article></div>}
  </section>
}

import { motion } from 'framer-motion'

export default function EmployeeMetricCard({ label, value, detail, icon: Icon, tone = 'violet' }) {
  const tones = { violet: 'bg-violet-50 text-violet-700', blue: 'bg-blue-50 text-blue-700', emerald: 'bg-emerald-50 text-emerald-700' }
  return <motion.article whileHover={{ y: -3 }} transition={{ duration: 0.18 }} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{value}</p><p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p></div><span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tones[tone]}`}><Icon size={20} /></span></div></motion.article>
}

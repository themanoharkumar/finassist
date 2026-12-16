import { motion } from 'framer-motion'

const colorMap = { blue: 'from-sky-50 to-white text-sky-700', violet: 'from-violet-50 to-white text-violet-700', emerald: 'from-emerald-50 to-white text-emerald-700', amber: 'from-amber-50 to-white text-amber-700', rose: 'from-rose-50 to-white text-rose-700' }
export default function ManagerStatCard({ title, value, note, icon: Icon, tone = 'blue' }) {
  return <motion.article whileHover={{ y: -3 }} className={`manager-stat-card manager-stat-${tone} rounded-2xl border border-white/80 bg-gradient-to-br ${colorMap[tone]} p-5 shadow-lg shadow-slate-900/5 backdrop-blur-xl`}><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-medium text-slate-500">{title}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{value}</p><p className="mt-1 text-[10px] leading-4 text-slate-500">{note}</p></div><span className="manager-stat-icon grid size-10 place-items-center rounded-xl bg-white/80 shadow-sm"><Icon size={18} /></span></div></motion.article>
}

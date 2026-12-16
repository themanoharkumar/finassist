import { motion } from 'framer-motion'
import { CalendarCheck, CalendarDays, Clock3, Coffee, UserMinus, UserRoundCheck } from 'lucide-react'

const icons = [CalendarDays, UserRoundCheck, CalendarCheck, Coffee, UserMinus, Clock3]
const tones = ['from-indigo-50 to-white text-indigo-700', 'from-emerald-50 to-white text-emerald-700', 'from-blue-50 to-white text-blue-700', 'from-orange-50 to-white text-orange-700', 'from-rose-50 to-white text-rose-700', 'from-violet-50 to-white text-violet-700']
export default function EmployeeAttendanceSummary({ summary, leaveBalance, holidayCount, weeklyOffs, totalHolidaysAndOffs }) {
  const cards = [
    ['Scheduled working days', summary.scheduledWorkingDays, 'After configured weekly offs and holidays'],
    ['Days present', `${summary.presentDays + summary.halfDays * 0.5} · ${summary.attendancePercent}%`, 'Present, WFH and half-day equivalents'],
    ['Approved leave taken', summary.approvedLeaveDays, `Remaining leave balance: ${leaveBalance} days`],
    ['Holidays & days off', totalHolidaysAndOffs ?? holidayCount + weeklyOffs, `${holidayCount} holidays · ${weeklyOffs} weekly offs`],
    ['Absent days', summary.absentDays, 'Unapproved absences in recorded dates'],
    ['Late arrivals', summary.lateArrivals, 'Based on recorded check-in times'],
  ]
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([title, value, detail], index) => { const Icon = icons[index]; return <motion.article key={title} whileHover={{ y: -3 }} className={`rounded-2xl border border-white/80 bg-gradient-to-br ${tones[index]} p-4 shadow-lg shadow-indigo-950/5 backdrop-blur-xl sm:p-5`}><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-medium text-slate-500">{title}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-[10px] leading-4 text-slate-500">{detail}</p></div><span className="grid size-10 place-items-center rounded-xl bg-white/80 shadow-sm"><Icon size={18} /></span></div></motion.article> })}</div>
}

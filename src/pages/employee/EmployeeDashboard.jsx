import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarCheck, CalendarDays, ClipboardList, Clock3, FileText, Gift, Sparkles, Wallet } from 'lucide-react'
import EmployeeDemoBadge from '../../components/employee/EmployeeDemoBadge.jsx'
import EmployeeMetricCard from '../../components/employee/EmployeeMetricCard.jsx'
import EmployeeNoticeList from '../../components/employee/EmployeeNoticeList.jsx'
import EmployeeRecentActivity from '../../components/employee/EmployeeRecentActivity.jsx'
import { activitiesDemo, employeeProfileDemo, noticesDemo, salaryRecordsDemo } from '../../data/employeeDemoData.js'
import { attendanceRecordsDemo } from '../../data/employeeAttendanceDemoData.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { isoLocalDate } from '../../utils/employeeAttendance.js'
import { formatDate, formatINR, latestPaidRecord, salaryTotals } from '../../utils/employeeFinance.js'

const greetingFor = (date) => { const hour = date.getHours(); return hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening' }

export default function EmployeeDashboard() {
  const { user } = useAuth()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 60000); return () => window.clearInterval(timer) }, [])
  const name = user?.name || employeeProfileDemo.name
  const totals = salaryTotals(salaryRecordsDemo, 'FY 2026-27')
  const latest = latestPaidRecord(salaryRecordsDemo)
  const todayAttendance = attendanceRecordsDemo.find((record) => record.date === isoLocalDate(now))

  return <div className="space-y-6">
    <section className="flex flex-col justify-between gap-4 rounded-3xl border border-emerald-100 bg-gradient-to-r from-emerald-50 via-cyan-50 to-sky-50 p-5 text-slate-800 shadow-sm sm:flex-row sm:items-center sm:p-7"><div><p className="text-sm font-medium text-emerald-700">{greetingFor(now)},</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{name}!</h1><p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 sm:text-sm"><span className="inline-flex items-center gap-1.5"><CalendarDays size={14} />{new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now)}</span><span className="inline-flex items-center gap-1.5"><Clock3 size={14} />{new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(now)}</span></p><p className="mt-3 text-xs text-slate-600">Employee ID: {employeeProfileDemo.employeeId} <span className="mx-1 text-slate-400">|</span>{employeeProfileDemo.department} Department <span className="mx-1 text-slate-400">|</span>{employeeProfileDemo.designation}</p></div><EmployeeDemoBadge /></section>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><EmployeeMetricCard label="Annual salary received" value={formatINR(totals.credited)} detail="FY 2026-27 · net salary actually credited" icon={Wallet} tone="violet" /><EmployeeMetricCard label="Annual incentives & bonuses" value={formatINR(totals.incentives)} detail="FY 2026-27 · paid incentives only" icon={Gift} tone="blue" /><EmployeeMetricCard label="Latest monthly salary received" value={formatINR(latest?.netCredited)} detail={`${latest?.month} payment · ${formatDate(latest?.paymentDate)} · ${latest?.status}`} icon={FileText} tone="emerald" /></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[['My Tasks','See your upcoming work','/demo/employee/tasks',ClipboardList],['Calendar','Attendance & holidays','/demo/employee/attendance',CalendarDays],['Payslips','Review salary statements','/demo/employee/payslips',FileText],['Expenses','Track your claims','/demo/employee/expenses',Wallet]].map(([title,description,to,Icon])=><Link key={title} to={to} className="group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"><span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Icon size={18}/></span><span className="min-w-0 flex-1"><b className="block text-sm text-slate-800">{title}</b><span className="mt-0.5 block text-[10px] text-slate-500">{description}</span></span><ArrowRight size={14} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600"/></Link>)}</section>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]"><EmployeeNoticeList notices={noticesDemo} /><div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-sky-50 p-5 text-slate-800 shadow-sm"><div className="absolute -right-8 -top-8 size-36 rounded-full bg-sky-200/45 blur-2xl" /><div className="relative"><span className="grid size-10 place-items-center rounded-xl bg-white text-violet-700 shadow-sm"><Sparkles size={20} /></span><p className="mt-4 text-lg font-semibold">Your Personal AI Financial Assistant</p><p className="mt-2 text-sm leading-6 text-slate-600">Ask anything about your salary, incentives, payslips and financial reports.</p><Link to="/demo/employee/assistant" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700">Start Conversation <ArrowRight size={16} /></Link><p className="mt-3 text-[11px] text-slate-500">Demo mode · backend records are not connected</p></div></section>
      <Link to="/demo/employee/attendance" className="block rounded-3xl border border-white/75 bg-white/45 p-5 shadow-xl shadow-indigo-950/5 backdrop-blur-2xl transition hover:-translate-y-0.5 hover:bg-white/65"><div className="flex items-start justify-between"><span className="grid size-10 place-items-center rounded-xl bg-indigo-100/80 text-indigo-700"><CalendarCheck size={19} /></span><span className="text-xs font-semibold text-indigo-700">Open module <ArrowRight size={14} className="ml-1 inline" /></span></div><h2 className="mt-3 font-semibold">Attendance &amp; Holidays</h2><p className="mt-1 text-xs leading-5 text-slate-500">Review your calendar, leave balance, and upcoming company holidays.</p><p className="mt-3 text-xs font-medium text-slate-700">Today: {todayAttendance ? todayAttendance.status.replaceAll('_', ' ') : 'No attendance record in demo'}</p></Link>
      <EmployeeRecentActivity activities={activitiesDemo} />
    </div></div>
  </div>
}

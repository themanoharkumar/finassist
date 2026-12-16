import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CalendarCheck, CalendarDays, Clock3, Sparkles } from 'lucide-react'
import EmployeeDemoBadge from '../../components/employee/EmployeeDemoBadge.jsx'
import EmployeeAttendanceCalendar from '../../components/employee/EmployeeAttendanceCalendar.jsx'
import EmployeeAttendanceNotices from '../../components/employee/EmployeeAttendanceNotices.jsx'
import EmployeeAttendanceSummary from '../../components/employee/EmployeeAttendanceSummary.jsx'
import EmployeeHolidayCalendar from '../../components/employee/EmployeeHolidayCalendar.jsx'
import EmployeeLeaveManagement from '../../components/employee/EmployeeLeaveManagement.jsx'
import EmployeeMonthlyAttendance from '../../components/employee/EmployeeMonthlyAttendance.jsx'
import { attendanceNoticesDemo, attendancePolicyDemo, attendanceRecordsDemo, holidaysDemo, leaveRequestsDemo, occasionalDaysOffDemo } from '../../data/employeeAttendanceDemoData.js'
import { employeeProfileDemo } from '../../data/employeeDemoData.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { downloadEmployeeAttendanceReport } from '../../services/employeeAttendanceService.js'
import { downloadEmployeeAttendancePdf } from '../../utils/employeePdf.js'
import { attendanceStatusLabels, formatHours, minutesBetween, periodForView, summarizeAttendance } from '../../utils/employeeAttendance.js'
import { formatDate } from '../../utils/employeeFinance.js'

const apiConfigured = Boolean(import.meta.env.VITE_API_BASE_URL)
const viewOptions = [['year', 'Calendar year'], ['financial-year', 'Financial year'], ['month', 'Month']]
const months = Array.from({ length: 12 }, (_, month) => new Intl.DateTimeFormat('en-IN', { month: 'long' }).format(new Date(2026, month, 1)))

export default function EmployeeAttendance() {
  const { user } = useAuth()
  const isDemo = useLocation().pathname.startsWith('/demo/')
  const useBackend = apiConfigured && !isDemo
  const [now, setNow] = useState(() => new Date())
  const [view, setView] = useState('year')
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [month, setMonth] = useState(() => new Date().getMonth())
  const [selectedDay, setSelectedDay] = useState(null)
  const [leaveRequests, setLeaveRequests] = useState(leaveRequestsDemo)
  const [downloadMessage, setDownloadMessage] = useState('')
  const [downloading, setDownloading] = useState(false)
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 60000); return () => window.clearInterval(timer) }, [])
  const name = user?.name || employeeProfileDemo.name
  const period = periodForView(view, year, month)
  const summary = useMemo(() => summarizeAttendance(attendanceRecordsDemo, holidaysDemo, attendancePolicyDemo, period.start, period.end), [period.start, period.end])
  const leavePeriod = view === 'financial-year' ? period : { start: `${year}-01-01`, end: `${year}-12-31` }
  const balance = useMemo(() => Object.entries(attendancePolicyDemo.annualLeaveEntitlements).reduce((total, [type, entitled]) => total + Math.max(0, entitled - leaveRequests.filter((request) => request.type === type && request.status === 'Approved' && request.startDate >= leavePeriod.start && request.startDate <= leavePeriod.end).reduce((sum, request) => sum + request.days, 0)), 0), [leaveRequests, leavePeriod.start, leavePeriod.end])
  const holidayOffTotal = summary.holidayDays + summary.weeklyOffs - holidaysDemo.filter((holiday) => holiday.date >= period.start && holiday.date <= period.end && !attendancePolicyDemo.workWeekDays.includes(new Date(`${holiday.date}T12:00:00`).getDay())).length
  const currentFinancialYear = now.getMonth() >= 3 ? `FY ${now.getFullYear()}-${String(now.getFullYear() + 1).slice(-2)}` : `FY ${now.getFullYear() - 1}-${String(now.getFullYear()).slice(-2)}`
  const activeRecord = selectedDay?.record
  const selectedDateMinutes = activeRecord ? Math.max(0, minutesBetween(activeRecord.checkIn, activeRecord.checkOut) - (activeRecord.breakMinutes || 0)) : 0

  const downloadReport = async () => {
    setDownloading(true); setDownloadMessage('')
    try {
      if (useBackend) {
        const blob = await downloadEmployeeAttendanceReport({ start_date: period.start, end_date: period.end, period: period.label })
        const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `attendance-report-${period.label.replaceAll(' ', '-')}.pdf`; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      } else {
        await downloadEmployeeAttendancePdf({ label: period.label, start: period.start, end: period.end, records: attendanceRecordsDemo, holidays: holidaysDemo, policy: attendancePolicyDemo, leaves: leaveRequests, profile: { ...employeeProfileDemo, name } })
      }
      setDownloadMessage(useBackend ? 'Attendance report downloaded from the configured backend.' : 'Sample attendance PDF downloaded.')
    } catch { setDownloadMessage('Could not download the attendance report. Check the PDF generation or configured backend.') }
    finally { setDownloading(false) }
  }

  return <div className="space-y-6"><header className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-white/75 bg-gradient-to-br from-white/65 via-indigo-50/50 to-sky-100/50 p-5 shadow-xl shadow-indigo-950/5 backdrop-blur-2xl sm:p-7"><div><div className="flex items-center gap-2 text-sm font-semibold text-indigo-700"><CalendarCheck size={17} />EMPLOYEE ATTENDANCE</div><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Your Attendance Overview</h1><p className="mt-1 text-sm text-slate-600">Attendance, leave balances, and company holiday information.</p><p className="mt-3 text-xs text-slate-600">{name} · {employeeProfileDemo.employeeId} · {employeeProfileDemo.department} · {employeeProfileDemo.designation}</p></div><div className="flex flex-col items-start gap-2 sm:items-end"><EmployeeDemoBadge /><p className="inline-flex items-center gap-1.5 text-xs text-slate-600"><CalendarDays size={14} />{new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }).format(now)}</p><p className="inline-flex items-center gap-1.5 text-xs text-slate-600"><Clock3 size={14} />{new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(now)}</p><p className="text-xs font-semibold text-indigo-700">Current financial year: {currentFinancialYear}</p></div></header>
    <p className="rounded-xl border border-amber-200 bg-amber-50/75 px-4 py-3 text-xs leading-5 text-amber-900">{attendancePolicyDemo.label} Attendance, holiday dates, and leave records below are fictional demonstration data and are not official HR records.</p>
    <section className="space-y-3"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">Attendance summary · {period.label}</h2><p className="mt-1 text-xs text-slate-500">Scheduled days respect the displayed work schedule and holiday fixture.</p></div><div className="flex flex-wrap gap-2"><label className="text-[10px] font-semibold text-slate-500">View<select value={view} onChange={(event) => setView(event.target.value)} className="ml-1.5 rounded-lg border border-slate-200 bg-white/75 px-3 py-2 text-xs">{viewOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="text-[10px] font-semibold text-slate-500">Year<select value={year} onChange={(event) => setYear(Number(event.target.value))} className="ml-1.5 rounded-lg border border-slate-200 bg-white/75 px-3 py-2 text-xs">{[2025, 2026, 2027].map((item) => <option key={item}>{item}</option>)}</select></label>{view === 'month' && <label className="text-[10px] font-semibold text-slate-500">Month<select value={month} onChange={(event) => setMonth(Number(event.target.value))} className="ml-1.5 rounded-lg border border-slate-200 bg-white/75 px-3 py-2 text-xs">{months.map((value, index) => <option key={value} value={index}>{value}</option>)}</select></label>}</div></div><EmployeeAttendanceSummary summary={summary} leaveBalance={balance} holidayCount={summary.holidayDays} weeklyOffs={summary.weeklyOffs} totalHolidaysAndOffs={holidayOffTotal} /></section>
    <EmployeeAttendanceCalendar view={view} year={year} month={month} records={attendanceRecordsDemo} holidays={holidaysDemo} policy={attendancePolicyDemo} pendingLeaves={leaveRequests.filter((leave) => leave.status === 'Pending Approval')} onSelectDay={setSelectedDay} />
    <EmployeeLeaveManagement policy={attendancePolicyDemo} holidays={holidaysDemo} requests={leaveRequests} onRequestsChange={setLeaveRequests} />
    <EmployeeHolidayCalendar holidays={holidaysDemo} year={year} start={view === 'financial-year' ? period.start : `${year}-01-01`} end={view === 'financial-year' ? period.end : `${year}-12-31`} label={view === 'financial-year' ? period.label : String(year)} policy={attendancePolicyDemo} occasionalDaysOff={occasionalDaysOffDemo} />
    <EmployeeAttendanceNotices notices={attendanceNoticesDemo} />
    <EmployeeMonthlyAttendance records={attendanceRecordsDemo} holidays={holidaysDemo} policy={attendancePolicyDemo} onDownload={downloadReport} />
    {downloadMessage && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-800">{downloading ? 'Preparing attendance report…' : downloadMessage}</p>}
    {selectedDay && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-3 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedDay(null) }}><article className="w-full max-w-lg rounded-3xl border border-white/70 bg-white/90 p-6 shadow-2xl backdrop-blur-2xl"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Attendance details</p><h2 className="mt-1 text-xl font-bold">{formatDate(selectedDay.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h2></div><button onClick={() => setSelectedDay(null)} className="rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-100">Close</button></div><div className="mt-4 rounded-2xl bg-indigo-50/80 p-4"><p className="text-sm font-semibold">{selectedDay.status === 'FUTURE' ? 'No record available' : attendanceStatusLabels[selectedDay.status]}</p>{selectedDay.record?.reason && <p className="mt-1 text-xs text-slate-600">{selectedDay.record.reason}</p>}{selectedDay.holiday && <p className="mt-1 text-xs text-slate-600">{selectedDay.holiday.description}</p>}</div><div className="mt-4 grid grid-cols-2 gap-3 text-xs"><div className="rounded-xl bg-white/70 p-3"><p className="text-slate-500">Check-in</p><p className="mt-1 font-semibold">{activeRecord?.checkIn || '—'}</p></div><div className="rounded-xl bg-white/70 p-3"><p className="text-slate-500">Check-out</p><p className="mt-1 font-semibold">{activeRecord?.checkOut || '—'}</p></div><div className="rounded-xl bg-white/70 p-3"><p className="text-slate-500">Working hours</p><p className="mt-1 font-semibold">{activeRecord?.checkIn ? formatHours(selectedDateMinutes) : '—'}</p></div><div className="rounded-xl bg-white/70 p-3"><p className="text-slate-500">Break duration</p><p className="mt-1 font-semibold">{activeRecord?.breakMinutes != null ? formatHours(activeRecord.breakMinutes) : '—'}</p></div><div className="col-span-2 rounded-xl bg-white/70 p-3"><p className="text-slate-500">Assigned shift</p><p className="mt-1 font-semibold">{activeRecord?.shift || attendancePolicyDemo.shift}</p></div></div><p className="mt-4 text-[10px] text-slate-500">Sample data only · details must be confirmed through the employee attendance system.</p></article></div>}
    <div className="flex items-center gap-2 text-[10px] text-slate-500"><Sparkles size={12} className="text-violet-500" />All state is local demonstration state until authenticated employee APIs are connected.</div>
  </div>
}

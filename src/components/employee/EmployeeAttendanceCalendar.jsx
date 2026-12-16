import { CalendarDays } from 'lucide-react'
import { attendanceStatusCell, attendanceStatusColors, attendanceStatusLabels, isoLocalDate } from '../../utils/employeeAttendance.js'

const monthNames = Array.from({ length: 12 }, (_, month) => new Intl.DateTimeFormat('en-IN', { month: 'long' }).format(new Date(2026, month, 1)))
const legend = ['PRESENT', 'ABSENT', 'HALF_DAY', 'APPROVED_LEAVE', 'WORK_FROM_HOME', 'WEEKLY_OFF', 'COMPANY_HOLIDAY', 'PENDING_LEAVE']

function MonthCalendar({ year, month, records, holidays, policy, pendingLeaves, onSelectDay, compact = false }) {
  const first = new Date(year, month, 1)
  const offset = first.getDay()
  const dayCount = new Date(year, month + 1, 0).getDate()
  const recordMap = new Map(records.map((record) => [record.date, record]))
  const holidayMap = new Map(holidays.map((holiday) => [holiday.date, holiday]))
  const pendingDays = new Set(pendingLeaves.flatMap((leave) => {
    const days = []; const cursor = new Date(`${leave.startDate}T12:00:00`); const end = new Date(`${leave.endDate}T12:00:00`)
    for (; cursor <= end; cursor.setDate(cursor.getDate() + 1)) days.push(isoLocalDate(cursor))
    return days
  }))
  const statusFor = (date) => {
    const record = recordMap.get(date)
    if (record) return record.status
    if (pendingDays.has(date)) return 'PENDING_LEAVE'
    if (holidayMap.has(date)) return 'COMPANY_HOLIDAY'
    if (!policy.workWeekDays.includes(new Date(`${date}T12:00:00`).getDay())) return 'WEEKLY_OFF'
    return 'FUTURE'
  }
  return <div className={`${compact ? 'rounded-xl border border-slate-100 bg-white/50 p-2.5' : 'rounded-2xl border border-white/70 bg-white/45 p-4'}`}><div className="mb-2 flex items-center justify-between"><h3 className={`${compact ? 'text-xs' : 'text-sm'} font-semibold text-slate-800`}>{monthNames[month]} {year}</h3>{!compact && <CalendarDays size={16} className="text-indigo-500" />}</div><div className="grid grid-cols-7 gap-1 text-center text-[9px] font-medium text-slate-400">{['Su','Mo','Tu','We','Th','Fr','Sa'].map((day) => <span key={day} className="py-1">{day}</span>)}{Array.from({ length: offset }, (_, index) => <span key={`blank-${index}`} />)}{Array.from({ length: dayCount }, (_, index) => {
    const date = isoLocalDate(new Date(year, month, index + 1))
    const status = statusFor(date)
    const record = recordMap.get(date)
    return <button key={date} type="button" title={`${date}: ${attendanceStatusLabels[status] || 'Not recorded'}`} onClick={() => onSelectDay({ date, status, record, holiday: holidayMap.get(date) })} className={`relative mx-auto grid aspect-square w-full max-w-8 place-items-center rounded-lg text-[10px] font-medium transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-indigo-400 ${status === 'FUTURE' ? 'text-slate-500 hover:bg-indigo-50' : `${attendanceStatusCell[status]} ring-1 ring-inset`} ${record?.late ? 'after:absolute after:right-0.5 after:top-0.5 after:size-1.5 after:rounded-full after:bg-orange-500' : ''}`}>{index + 1}</button>
  })}</div></div>
}

export default function EmployeeAttendanceCalendar({ view, year, month, records, holidays, policy, pendingLeaves, onSelectDay }) {
  const months = view === 'financial-year' ? Array.from({ length: 12 }, (_, index) => (index + 3) % 12) : Array.from({ length: 12 }, (_, index) => index)
  return <section className="rounded-3xl border border-white/75 bg-white/40 p-4 shadow-xl shadow-indigo-950/5 backdrop-blur-2xl sm:p-6"><div className="mb-4"><h2 className="text-lg font-semibold">Annual Attendance Calendar</h2><p className="mt-1 text-xs text-slate-500">Select a day to inspect its attendance details.</p></div>{view === 'month' ? <MonthCalendar year={year} month={month} records={records} holidays={holidays} policy={policy} pendingLeaves={pendingLeaves} onSelectDay={onSelectDay} /> : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{months.map((item) => <MonthCalendar key={`${year}-${item}`} year={view === 'financial-year' && item < 3 ? year + 1 : year} month={item} records={records} holidays={holidays} policy={policy} pendingLeaves={pendingLeaves} onSelectDay={onSelectDay} compact />)}</div>}<div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-white/70 pt-4">{legend.map((status) => <span key={status} className="inline-flex items-center gap-1.5 text-[10px] text-slate-600"><span className={`size-2.5 rounded-full ${attendanceStatusColors[status]}`} />{attendanceStatusLabels[status]}</span>)}</div></section>
}

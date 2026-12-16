export const attendanceStatusLabels = {
  PRESENT: 'Present', ABSENT: 'Absent', HALF_DAY: 'Half Day', APPROVED_LEAVE: 'Approved Leave',
  WORK_FROM_HOME: 'Work From Home', WEEKLY_OFF: 'Weekly Off', COMPANY_HOLIDAY: 'Company / Festival Holiday',
  PENDING_LEAVE: 'Pending Leave',
}
export const attendanceStatusColors = {
  PRESENT: 'bg-emerald-500', ABSENT: 'bg-rose-500', HALF_DAY: 'bg-amber-400', APPROVED_LEAVE: 'bg-blue-500',
  WORK_FROM_HOME: 'bg-violet-500', WEEKLY_OFF: 'bg-slate-300', COMPANY_HOLIDAY: 'bg-orange-400', PENDING_LEAVE: 'bg-sky-300',
}
export const attendanceStatusCell = {
  PRESENT: 'bg-emerald-100 text-emerald-800 ring-emerald-200', ABSENT: 'bg-rose-100 text-rose-800 ring-rose-200',
  HALF_DAY: 'bg-amber-100 text-amber-900 ring-amber-200', APPROVED_LEAVE: 'bg-blue-100 text-blue-800 ring-blue-200',
  WORK_FROM_HOME: 'bg-violet-100 text-violet-800 ring-violet-200', WEEKLY_OFF: 'bg-slate-100 text-slate-500 ring-slate-200',
  COMPANY_HOLIDAY: 'bg-orange-100 text-orange-800 ring-orange-200', PENDING_LEAVE: 'bg-sky-100 text-sky-800 ring-sky-200',
}

export const isoLocalDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const enumerateDates = (start, end) => {
  const result = []
  const cursor = new Date(`${start}T12:00:00`)
  const last = new Date(`${end}T12:00:00`)
  while (cursor <= last) { result.push(isoLocalDate(cursor)); cursor.setDate(cursor.getDate() + 1) }
  return result
}
export const leaveDaysBetween = (start, end, policy, holidays) => enumerateDates(start, end).filter((iso) => {
  const date = new Date(`${iso}T12:00:00`)
  return policy.workWeekDays.includes(date.getDay()) && !holidays.some((holiday) => holiday.date === iso)
}).length
export const minutesBetween = (start, end) => {
  if (!start || !end) return 0
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  return Math.max(0, eh * 60 + em - sh * 60 - sm)
}
export const formatHours = (minutes) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
export const periodForView = (view, year, month) => view === 'financial-year'
  ? { start: `${year}-04-01`, end: `${year + 1}-03-31`, label: `FY ${year}-${String(year + 1).slice(-2)}` }
  : view === 'month'
    ? { start: `${year}-${String(month + 1).padStart(2, '0')}-01`, end: isoLocalDate(new Date(year, month + 1, 0)), label: new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(year, month, 1)) }
    : { start: `${year}-01-01`, end: `${year}-12-31`, label: String(year) }

export function summarizeAttendance(records, holidays, policy, start, end) {
  const periodDays = enumerateDates(start, end)
  const scheduleDays = periodDays.filter((iso) => policy.workWeekDays.includes(new Date(`${iso}T12:00:00`).getDay()) && !holidays.some((holiday) => holiday.date === iso))
  const relevant = records.filter((record) => record.date >= start && record.date <= end)
  const count = (status) => relevant.filter((record) => record.status === status).length
  const present = count('PRESENT') + count('WORK_FROM_HOME')
  const halfDays = count('HALF_DAY')
  const absent = count('ABSENT')
  const leaves = count('APPROVED_LEAVE')
  const scheduledWorkingDays = scheduleDays.length
  const recordedScheduledDays = present + halfDays + absent + leaves
  const daysAttended = present + halfDays * 0.5
  const holidaysCount = periodDays.filter((iso) => holidays.some((holiday) => holiday.date === iso)).length
  const weeklyOffs = periodDays.filter((iso) => !policy.workWeekDays.includes(new Date(`${iso}T12:00:00`).getDay())).length
  return {
    scheduledWorkingDays, presentDays: present, halfDays, absentDays: absent, approvedLeaveDays: leaves,
    holidayDays: holidaysCount, weeklyOffs, lateArrivals: relevant.filter((record) => record.late).length,
    attendancePercent: recordedScheduledDays ? Math.round(daysAttended / recordedScheduledDays * 1000) / 10 : 0,
    totalWorkingMinutes: relevant.reduce((total, record) => total + Math.max(0, minutesBetween(record.checkIn, record.checkOut) - (record.breakMinutes || 0)), 0),
  }
}

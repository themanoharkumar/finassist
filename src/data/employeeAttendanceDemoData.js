const isoDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const holidayRecords = [
  { id: 'h-1', name: 'New Year Holiday', date: '2026-01-01', category: 'Company-Specific', description: 'Sample company holiday.', optional: false },
  { id: 'h-2', name: 'Republic Day', date: '2026-01-26', category: 'National', description: 'National holiday sample for the demo calendar.', optional: false },
  { id: 'h-3', name: 'Spring Festival Holiday', date: '2026-03-06', category: 'Religious & Festival', description: 'Sample festival holiday. Confirm official dates with HR.', optional: false },
  { id: 'h-4', name: 'Regional Observance', date: '2026-04-14', category: 'Regional', description: 'Illustrative regional holiday configured for this demo.', optional: true },
  { id: 'h-5', name: 'Independence Day', date: '2026-08-15', category: 'National', description: 'National holiday sample for the demo calendar.', optional: false },
  { id: 'h-6', name: 'Company Foundation Day', date: '2026-09-18', category: 'Company-Specific', description: 'Sample company-wide day off.', optional: false },
  { id: 'h-7', name: 'Autumn Festival Holiday', date: '2026-10-20', category: 'Religious & Festival', description: 'Sample festival holiday. Confirm official dates with HR.', optional: false },
  { id: 'h-8', name: 'Year-end Optional Day', date: '2026-12-24', category: 'Optional', description: 'Optional holiday in this fictional policy.', optional: true },
  { id: 'h-9', name: 'Christmas Day', date: '2026-12-25', category: 'Religious & Festival', description: 'Sample company holiday.', optional: false },
  { id: 'h-10', name: 'New Year Holiday', date: '2027-01-01', category: 'Company-Specific', description: 'Sample company holiday.', optional: false },
  { id: 'h-11', name: 'Republic Day', date: '2027-01-26', category: 'National', description: 'National holiday sample for the demo calendar.', optional: false },
  { id: 'h-12', name: 'Spring Festival Holiday', date: '2027-03-12', category: 'Religious & Festival', description: 'Sample festival holiday. Confirm official dates with HR.', optional: false },
]

export const attendancePolicyDemo = {
  label: 'Fictional demo policy: Monday–Friday schedule; Saturday and Sunday weekly offs.',
  workWeekDays: [1, 2, 3, 4, 5],
  shift: '09:00–17:30',
  standardBreakMinutes: 60,
  annualLeaveEntitlements: { CL: 12, SL: 10, EL: 15, PL: 12, LWP: 0, Optional: 2 },
  maxLeaveDaysWithoutDocument: 3,
}

export const holidaysDemo = holidayRecords.map((holiday) => ({
  ...holiday,
  day: new Intl.DateTimeFormat('en-IN', { weekday: 'long' }).format(new Date(`${holiday.date}T12:00:00`)),
  publishedBy: 'People Operations (demo)',
}))

export const approvedLeavesDemo = [
  { id: 'leave-approved-1', type: 'CL', startDate: '2026-02-16', endDate: '2026-02-17', days: 2, reason: 'Personal commitment', status: 'Approved', requestedAt: '2026-02-01T10:00:00', decidedAt: '2026-02-02T12:00:00', decidedBy: 'HR (demo)' },
  { id: 'leave-approved-2', type: 'SL', startDate: '2026-05-11', endDate: '2026-05-11', days: 1, reason: 'Health appointment', status: 'Approved', requestedAt: '2026-05-08T09:00:00', decidedAt: '2026-05-08T14:00:00', decidedBy: 'Manager (demo)' },
]

export const leaveRequestsDemo = [
  ...approvedLeavesDemo,
  { id: 'leave-pending-1', type: 'EL', startDate: '2026-12-21', endDate: '2026-12-22', days: 2, reason: 'Planned personal time', status: 'Pending Approval', requestedAt: '2026-12-05T11:15:00', decidedAt: null, decidedBy: null },
  { id: 'leave-rejected-1', type: 'Optional', startDate: '2026-06-19', endDate: '2026-06-19', days: 1, reason: 'Sample request', status: 'Rejected', requestedAt: '2026-06-10T09:00:00', decidedAt: '2026-06-11T10:30:00', decidedBy: 'HR (demo)' },
]

export const attendanceRecordsDemo = (() => {
  const records = []
  const leaveDays = new Map([
    ['2026-02-16', 'CL'], ['2026-02-17', 'CL'], ['2026-05-11', 'SL'],
  ])
  const today = new Date()
  const end = new Date(Math.min(today.getTime(), new Date(2026, 11, 11, 23, 59, 59).getTime()))
  let scheduledIndex = 0
  for (let date = new Date(2026, 0, 1); date <= end; date.setDate(date.getDate() + 1)) {
    const iso = isoDate(date)
    const holiday = holidayRecords.find((item) => item.date === iso)
    const weekday = date.getDay()
    if (holiday) {
      records.push({ date: iso, status: holiday.optional ? 'COMPANY_HOLIDAY' : 'COMPANY_HOLIDAY', reason: holiday.name, checkIn: null, checkOut: null, breakMinutes: null, shift: attendancePolicyDemo.shift })
      continue
    }
    if (!attendancePolicyDemo.workWeekDays.includes(weekday)) {
      records.push({ date: iso, status: 'WEEKLY_OFF', reason: weekday === 0 ? 'Sunday weekly off (demo policy)' : 'Saturday weekly off (demo policy)', checkIn: null, checkOut: null, breakMinutes: null, shift: attendancePolicyDemo.shift })
      continue
    }
    const leaveType = leaveDays.get(iso)
    if (leaveType) {
      records.push({ date: iso, status: 'APPROVED_LEAVE', reason: `${leaveType} approved leave`, checkIn: null, checkOut: null, breakMinutes: null, shift: attendancePolicyDemo.shift })
      scheduledIndex += 1
      continue
    }
    const absent = scheduledIndex > 0 && scheduledIndex % 29 === 0
    const halfDay = !absent && scheduledIndex > 0 && scheduledIndex % 23 === 0
    const workFromHome = !absent && !halfDay && scheduledIndex > 0 && scheduledIndex % 11 === 0
    const late = !absent && !halfDay && scheduledIndex > 0 && scheduledIndex % 7 === 0
    const status = absent ? 'ABSENT' : halfDay ? 'HALF_DAY' : workFromHome ? 'WORK_FROM_HOME' : 'PRESENT'
    const checkIn = absent ? null : late ? '09:18' : '08:56'
    const checkOut = absent ? null : halfDay ? '13:00' : '17:32'
    records.push({ date: iso, status, reason: absent ? 'Unapproved absence (sample)' : null, checkIn, checkOut, breakMinutes: absent ? null : attendancePolicyDemo.standardBreakMinutes, shift: attendancePolicyDemo.shift, late })
    scheduledIndex += 1
  }
  return records
})()

export const attendanceNoticesDemo = [
  { id: 'attendance-notice-1', title: 'Holiday calendar is a demonstration sample', description: 'The dates shown in this employee portal are fictional examples for UI testing. Please use the official company HR calendar for actual holiday and attendance decisions.', publishedBy: 'People Operations (demo)', publishedAt: '2026-12-10T09:00:00', applicableTo: 'All employees · demo', dateRange: '2026 calendar year', priority: 'Important', read: false, attachment: 'Sample-holiday-calendar.pdf' },
  { id: 'attendance-notice-2', title: 'Year-end attendance review', description: 'Review your attendance entries and submit corrections to HR through the company process. This sample notice does not represent a real company instruction.', publishedBy: 'HR Department (demo)', publishedAt: '2026-12-08T14:30:00', applicableTo: 'Finance Department · demo', dateRange: 'December 2026', priority: 'Normal', read: false, attachment: null },
  { id: 'attendance-notice-3', title: 'Weekly schedule policy sample', description: 'This demonstration uses a Monday to Friday working schedule, with Saturday and Sunday listed as weekly offs. Actual schedules must be supplied by company policy.', publishedBy: 'Company Administration (demo)', publishedAt: '2026-12-01T10:00:00', applicableTo: 'All employees · demo', dateRange: 'Policy sample', priority: 'Normal', read: true, attachment: null },
]

export const occasionalDaysOffDemo = [
  { date: '2026-09-19', title: 'Company shutdown day (sample)', reason: 'Illustrative annual maintenance closure.', publishedBy: 'Company Administration (demo)', type: 'Shutdown' },
  { date: '2026-11-06', title: 'Compensatory off (sample)', reason: 'Illustrative compensatory day off.', publishedBy: 'HR Department (demo)', type: 'Compensatory off' },
]

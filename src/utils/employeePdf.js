import { formatDate } from './employeeFinance.js'
import { formatHours, summarizeAttendance } from './employeeAttendance.js'

const money = (value) => `INR ${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const PAGE = { left: 15, right: 195, bottom: 280 }

function addPageHeading(doc, title, subtitle) {
  doc.setFillColor(20, 28, 52)
  doc.rect(0, 0, 210, 34, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text('FINASSIST AI  |  EMPLOYEE PORTAL', PAGE.left, 11)
  doc.setFontSize(17)
  doc.text(title, PAGE.left, 21)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(subtitle, PAGE.left, 28)
  doc.setTextColor(30, 41, 59)
}

function newContentPage(doc, title, subtitle) {
  doc.addPage()
  addPageHeading(doc, title, subtitle)
  return 43
}

function addTable(doc, state, title, columns, rows, widths) {
  const { docTitle, subtitle } = state
  if (state.y > PAGE.bottom - 18) state.y = newContentPage(doc, docTitle, subtitle)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(49, 46, 129)
  doc.text(title, PAGE.left, state.y)
  state.y += 5

  const drawHeader = () => {
    doc.setFillColor(238, 242, 255)
    doc.rect(PAGE.left, state.y, PAGE.right - PAGE.left, 8, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(51, 65, 85)
    let x = PAGE.left + 2
    columns.forEach((column, index) => {
      doc.text(column, x, state.y + 5.5)
      x += widths[index]
    })
    state.y += 8
  }
  drawHeader()

  rows.forEach((row) => {
    const cells = row.map((value, index) => doc.splitTextToSize(String(value ?? '—'), widths[index] - 4))
    const rowHeight = Math.max(8, ...cells.map((lines) => lines.length * 3.6 + 4))
    if (state.y + rowHeight > PAGE.bottom) {
      state.y = newContentPage(doc, docTitle, subtitle)
      drawHeader()
    }
    if (state.rowIndex % 2 === 1) {
      doc.setFillColor(248, 250, 252)
      doc.rect(PAGE.left, state.y, PAGE.right - PAGE.left, rowHeight, 'F')
    }
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(30, 41, 59)
    let x = PAGE.left + 2
    cells.forEach((lines, index) => {
      doc.text(lines, x, state.y + 4.5)
      x += widths[index]
    })
    doc.setDrawColor(226, 232, 240)
    doc.line(PAGE.left, state.y + rowHeight, PAGE.right, state.y + rowHeight)
    state.y += rowHeight
    state.rowIndex += 1
  })
  state.y += 8
}

function finishPdf(doc, fileName) {
  const count = doc.internal.getNumberOfPages()
  for (let page = 1; page <= count; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text('Sample employee data · Not an official payroll document', PAGE.left, 288)
    doc.text(`Page ${page} of ${count}`, PAGE.right, 288, { align: 'right' })
  }
  doc.save(fileName)
}

async function createPdf(title, subtitle) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  addPageHeading(doc, title, subtitle)
  doc.setFillColor(245, 243, 255)
  doc.roundedRect(PAGE.left, 39, PAGE.right - PAGE.left, 10, 2, 2, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(91, 33, 182)
  doc.text('DEMONSTRATION DATA  ·  Not an official employee financial record', PAGE.left + 3, 45)
  return { doc, state: { y: 58, docTitle: title, subtitle, rowIndex: 0 } }
}

export async function downloadEmployeePayslipPdf(record, profile) {
  const subtitle = `${record.financialYear} · ${record.month} · Generated ${formatDate(new Date())}`
  const { doc, state } = await createPdf('Employee Salary Slip', subtitle)
  addTable(doc, state, 'Employee and payment details', ['Employee', 'Employee ID', 'Department', 'Designation', 'Period', 'Payment'], [
    [profile.name, profile.employeeId, profile.department, profile.designation, record.period, `${record.status} · ${formatDate(record.paymentDate)}`],
  ], [42, 27, 30, 35, 23, 23])
  const earnRows = [
    ['Basic salary', money(record.earnings.basic)], ['HRA', money(record.earnings.hra)],
    ['Allowances', money(record.earnings.allowances)], ['Incentives', money(record.earnings.incentives)],
    ['Bonuses', money(record.earnings.bonuses)], ['Other earnings', money(record.earnings.other)],
    ['Gross salary', money(record.gross)],
  ]
  addTable(doc, state, 'Earnings', ['Description', 'Amount'], earnRows, [130, 50])
  const deductionRows = [
    ['Provident Fund', money(record.deductions.providentFund)], ['Professional tax', money(record.deductions.professionalTax)],
    ['Income tax', money(record.deductions.incomeTax)], ['Other deductions', money(record.deductions.other)],
    ['Total deductions', money(record.totalDeductions)],
  ]
  addTable(doc, state, 'Deductions', ['Description', 'Amount'], deductionRows, [130, 50])
  addTable(doc, state, 'Net payment', ['Net salary credited', 'Payment date', 'Payment status'], [[money(record.netCredited), formatDate(record.paymentDate), record.status]], [65, 60, 55])
  finishPdf(doc, `payslip-${record.month.toLowerCase()}-${record.financialYear.replaceAll(' ', '-')}.pdf`)
}

export async function downloadEmployeeFinancialReportPdf({ year, rows, claims, totals, profile }) {
  const subtitle = `${year} · Generated ${formatDate(new Date())}`
  const { doc, state } = await createPdf('Personal Financial Report', subtitle)
  addTable(doc, state, 'Employee profile', ['Name', 'Employee ID', 'Department', 'Designation'], [[profile.name, profile.employeeId, profile.department, profile.designation]], [50, 40, 42, 48])
  addTable(doc, state, 'Annual summary', ['Net salary credited', 'Incentives and bonuses', 'Paid months'], [[money(totals.credited), money(totals.incentives), String(rows.length)]], [65, 75, 40])
  addTable(doc, state, 'Monthly payslip and payment summary', ['Month', 'Gross', 'Deductions', 'Net credited', 'Payment date'], rows.map((row) => [row.month, money(row.gross), money(row.totalDeductions), money(row.netCredited), formatDate(row.paymentDate)]), [30, 36, 36, 40, 38])
  addTable(doc, state, 'Earnings breakdown', ['Month', 'Basic', 'HRA', 'Allowances', 'Incentives', 'Bonuses', 'Other'], rows.map((row) => [row.month, money(row.earnings.basic), money(row.earnings.hra), money(row.earnings.allowances), money(row.earnings.incentives), money(row.earnings.bonuses), money(row.earnings.other)]), [25, 25, 25, 28, 25, 25, 27])
  addTable(doc, state, 'Deduction breakdown', ['Month', 'Provident fund', 'Professional tax', 'Income tax', 'Other', 'Total'], rows.map((row) => [row.month, money(row.deductions.providentFund), money(row.deductions.professionalTax), money(row.deductions.incomeTax), money(row.deductions.other), money(row.totalDeductions)]), [27, 34, 34, 30, 23, 32])
  addTable(doc, state, 'Incentive and bonus history', ['Month', 'Incentives', 'Bonuses'], rows.filter((row) => row.earnings.incentives || row.earnings.bonuses).map((row) => [row.month, money(row.earnings.incentives), money(row.earnings.bonuses)]), [60, 60, 60])
  addTable(doc, state, 'Employee expense and reimbursement records', ['Expense', 'Category', 'Amount', 'Date', 'Approval status'], claims.map((row) => [row.title, row.category, money(row.amount), formatDate(row.date), row.status]), [55, 35, 30, 30, 30])
  addTable(doc, state, 'Salary payment history', ['Payment period', 'Amount credited', 'Date credited', 'Status'], rows.map((row) => [row.period, money(row.netCredited), formatDate(row.paymentDate), row.status]), [50, 48, 45, 37])
  finishPdf(doc, `financial-report-${year.replaceAll(' ', '-')}.pdf`)
}

export async function downloadEmployeeAttendancePdf({ label, start, end, records, holidays, policy, leaves, profile }) {
  const { doc, state } = await createPdf('Annual Attendance Report', `${label} · Generated ${formatDate(new Date())}`)
  const summary = summarizeAttendance(records, holidays, policy, start, end)
  addTable(doc, state, 'Employee profile', ['Name', 'Employee ID', 'Department', 'Designation'], [[profile.name, profile.employeeId, profile.department, profile.designation]], [50, 40, 42, 48])
  addTable(doc, state, 'Attendance summary', ['Scheduled workdays', 'Present', 'Absent', 'Approved leave', 'Holidays', 'Weekly offs', 'Attendance'], [[summary.scheduledWorkingDays, summary.presentDays, summary.absentDays, summary.approvedLeaveDays, summary.holidayDays, summary.weeklyOffs, `${summary.attendancePercent}%`]], [27, 22, 22, 28, 22, 24, 35])
  const yearStart = Number(start.slice(0, 4))
  const monthRows = Array.from({ length: 12 }, (_, index) => {
    const actualMonth = start.endsWith('-04-01') ? (index + 3) % 12 : index
    const actualYear = start.endsWith('-04-01') && actualMonth < 3 ? yearStart + 1 : yearStart
    const monthStart = `${actualYear}-${String(actualMonth + 1).padStart(2, '0')}-01`
    const monthEndDate = new Date(actualYear, actualMonth + 1, 0)
    const monthEnd = `${actualYear}-${String(actualMonth + 1).padStart(2, '0')}-${String(monthEndDate.getDate()).padStart(2, '0')}`
    const item = summarizeAttendance(records, holidays, policy, monthStart, monthEnd)
    return [new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(actualYear, actualMonth, 1)), item.scheduledWorkingDays, item.presentDays, item.absentDays, item.approvedLeaveDays, item.holidayDays]
  })
  addTable(doc, state, 'Month-wise attendance summary', ['Month', 'Workdays', 'Present', 'Absent', 'Leaves', 'Holidays'], monthRows, [54, 25, 25, 25, 25, 25])
  const leaveTypes = ['CL', 'SL', 'EL', 'PL', 'LWP', 'Optional']
  addTable(doc, state, 'Approved leave category breakdown', ['Leave type', 'Approved days', 'Requests'], leaveTypes.map((type) => [type, leaves.filter((leave) => leave.type === type && leave.status === 'Approved' && leave.startDate >= start && leave.startDate <= end).reduce((sum, leave) => sum + leave.days, 0), leaves.filter((leave) => leave.type === type && leave.status === 'Approved' && leave.startDate >= start && leave.startDate <= end).length]), [70, 55, 54])
  const holidayRows = holidays.filter((holiday) => holiday.date >= start && holiday.date <= end).map((holiday) => [holiday.name, formatDate(holiday.date), holiday.category, holiday.optional ? 'Optional' : 'Compulsory'])
  addTable(doc, state, 'Festival and public holidays', ['Holiday', 'Date', 'Category', 'Policy'], holidayRows.length ? holidayRows : [['No holidays listed', '—', '—', '—']], [65, 38, 45, 31])
  const dailyRows = records.filter((record) => record.date >= start && record.date <= end).sort((a, b) => a.date.localeCompare(b.date)).map((record) => {
    const grossMinutes = record.checkIn && record.checkOut ? (Number(record.checkOut.slice(0, 2)) * 60 + Number(record.checkOut.slice(3))) - (Number(record.checkIn.slice(0, 2)) * 60 + Number(record.checkIn.slice(3))) - (record.breakMinutes || 0) : 0
    return [formatDate(record.date), new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(new Date(`${record.date}T12:00:00`)), record.checkIn || '—', record.checkOut || '—', record.checkIn ? formatHours(grossMinutes) : '—', record.status.replaceAll('_', ' '), record.reason || (record.late ? 'Late arrival' : '—')]
  })
  addTable(doc, state, 'Complete daily attendance records', ['Date', 'Day', 'In', 'Out', 'Hours', 'Status', 'Remarks'], dailyRows.length ? dailyRows : [['No sample records', '—', '—', '—', '—', '—', '—']], [26, 17, 17, 17, 21, 37, 45])
  finishPdf(doc, `attendance-report-${label.replaceAll(' ', '-')}.pdf`)
}

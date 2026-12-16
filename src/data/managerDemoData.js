const monthNames = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March']

export const managerProfileDemo = { id: 'DEMO-MGR-001', name: 'Alex Morgan', designation: 'Finance Manager', department: 'Finance', email: 'alex.morgan@demo.example' }
export const managerFinancialYearsDemo = ['FY 2026-27', 'FY 2025-26', 'FY 2024-25']

export const managerEmployeesDemo = [
  { id: 'EMP-DEMO-1001', name: 'Aarav Mehta', department: 'Finance', designation: 'Senior Analyst', joiningDate: '2022-04-11', status: 'Active', monthlyGross: 142000, annualPaid: 1083200, incentivePaid: 45000, deductionsPaid: 258000, pendingSalary: 0 },
  { id: 'EMP-DEMO-1002', name: 'Maya Iyer', department: 'Operations', designation: 'Operations Lead', joiningDate: '2021-08-02', status: 'Active', monthlyGross: 168000, annualPaid: 1296000, incentivePaid: 72000, deductionsPaid: 312000, pendingSalary: 0 },
  { id: 'EMP-DEMO-1003', name: 'Kabir Shah', department: 'Engineering', designation: 'Software Engineer', joiningDate: '2023-01-16', status: 'Active', monthlyGross: 156000, annualPaid: 1180800, incentivePaid: 30000, deductionsPaid: 290000, pendingSalary: 156000 },
  { id: 'EMP-DEMO-1004', name: 'Nisha Rao', department: 'People', designation: 'People Partner', joiningDate: '2020-06-08', status: 'On Leave', monthlyGross: 132000, annualPaid: 1008000, incentivePaid: 28000, deductionsPaid: 232000, pendingSalary: 0 },
  { id: 'EMP-DEMO-1005', name: 'Dev Patel', department: 'Sales', designation: 'Account Executive', joiningDate: '2024-02-19', status: 'Active', monthlyGross: 118000, annualPaid: 888000, incentivePaid: 96000, deductionsPaid: 208000, pendingSalary: 0 },
]

export const companyFinanceDemo = {
  revenue: 12390000, revenueGrowth: 8.4, expenses: 8400000, operatingExpenses: 3150000, payrollExpenses: 4380000, otherExpenses: 870000,
  profit: 3990000, previousProfit: 3620000, profitMargin: 32.2,
  allocatedBudget: 12500000, utilizedBudget: 8100000, remainingBudget: 4400000,
  monthly: [
    { month: 'Apr', revenue: 920000, expenses: 650000 }, { month: 'May', revenue: 980000, expenses: 680000 }, { month: 'Jun', revenue: 1010000, expenses: 690000 },
    { month: 'Jul', revenue: 1030000, expenses: 700000 }, { month: 'Aug', revenue: 980000, expenses: 710000 }, { month: 'Sep', revenue: 1080000, expenses: 720000 },
    { month: 'Oct', revenue: 1120000, expenses: 730000 }, { month: 'Nov', revenue: 1050000, expenses: 740000 }, { month: 'Dec', revenue: 1130000, expenses: 760000 },
    { month: 'Jan', revenue: 1020000, expenses: 690000 }, { month: 'Feb', revenue: 990000, expenses: 680000 }, { month: 'Mar', revenue: 1080000, expenses: 650000 },
  ],
}

export const employeeSalaryDemo = Object.fromEntries(managerEmployeesDemo.map((employee) => [employee.id, monthNames.map((month, index) => {
  const year = index < 9 ? 2026 : 2027
  const incentive = index === 3 ? 12000 : index === 7 ? 8000 : 0
  const basic = Math.round(employee.monthlyGross * 0.5)
  const hra = Math.round(employee.monthlyGross * 0.25)
  const allowance = employee.monthlyGross - basic - hra - incentive
  const deductions = Math.round(employee.monthlyGross * 0.18)
  const paid = !(employee.pendingSalary && month === 'December')
  return { id: `${employee.id}-${year}-${month}`, month, period: `${month} ${year}`, basic, hra, allowances: allowance, incentive, gross: employee.monthlyGross, deductions, net: employee.monthlyGross - deductions, paymentDate: paid ? `${year}-${String(index < 9 ? index + 4 : index - 8).padStart(2, '0')}-28` : null, status: paid ? 'Paid' : 'Pending verification' }
})]))

export const managerLeaveRequestsDemo = [
  { id: 'LVE-DEMO-301', employeeId: 'EMP-DEMO-1001', employeeName: 'Aarav Mehta', department: 'Finance', type: 'Casual Leave', startDate: '2026-12-16', endDate: '2026-12-17', days: 2, reason: 'Family commitment', submittedAt: '2026-12-09T10:15:00', status: 'Pending', attachment: null },
  { id: 'LVE-DEMO-302', employeeId: 'EMP-DEMO-1004', employeeName: 'Nisha Rao', department: 'People', type: 'Sick Leave', startDate: '2026-12-11', endDate: '2026-12-11', days: 1, reason: 'Medical appointment', submittedAt: '2026-12-10T08:45:00', status: 'Pending', attachment: 'medical-note-demo.pdf' },
  { id: 'LVE-DEMO-303', employeeId: 'EMP-DEMO-1002', employeeName: 'Maya Iyer', department: 'Operations', type: 'Earned Leave', startDate: '2026-12-01', endDate: '2026-12-02', days: 2, reason: 'Personal time', submittedAt: '2026-11-17T12:30:00', status: 'Approved', decidedAt: '2026-11-18T09:00:00', decidedBy: 'Alex Morgan (demo)' },
  { id: 'LVE-DEMO-304', employeeId: 'EMP-DEMO-1005', employeeName: 'Dev Patel', department: 'Sales', type: 'Casual Leave', startDate: '2026-10-12', endDate: '2026-10-12', days: 1, reason: 'Personal appointment', submittedAt: '2026-10-09T14:00:00', status: 'Rejected', decidedAt: '2026-10-10T10:20:00', decidedBy: 'Alex Morgan (demo)' },
]

export const managerTasksDemo = [
  { id: 'TSK-DEMO-401', title: 'Reconcile November travel claims', description: 'Match submitted travel receipts against the corporate card statement.', category: 'Financial Task', assigneeIds: ['EMP-DEMO-1001'], department: 'Finance', assignedAt: '2026-12-09', startDate: '2026-12-10', dueDate: '2026-12-15', priority: 'High', status: 'In Progress', completion: 45, instructions: 'Flag duplicate receipts and leave a note for unmatched entries.', attachment: null, comments: [] },
  { id: 'TSK-DEMO-402', title: 'Review vendor invoice batch', description: 'Check the Q4 invoice batch for missing purchase order references.', category: 'Weekly Task', assigneeIds: ['EMP-DEMO-1002'], department: 'Operations', assignedAt: '2026-12-08', startDate: '2026-12-09', dueDate: '2026-12-17', priority: 'Medium', status: 'Pending', completion: 0, instructions: 'Use the finance review checklist.', attachment: null, comments: [] },
  { id: 'TSK-DEMO-403', title: 'Prepare monthly close notes', description: 'Summarize open reconciliations for the finance close meeting.', category: 'Monthly Task', assigneeIds: ['EMP-DEMO-1001', 'EMP-DEMO-1003'], department: 'Finance', assignedAt: '2026-12-02', startDate: '2026-12-04', dueDate: '2026-12-10', priority: 'Urgent', status: 'Overdue', completion: 20, instructions: 'Include open items and owners.', attachment: null, comments: [] },
  { id: 'TSK-DEMO-404', title: 'Archive October statements', description: 'Confirm statements are filed in the finance workspace.', category: 'Project Task', assigneeIds: ['EMP-DEMO-1003'], department: 'Engineering', assignedAt: '2026-11-28', startDate: '2026-12-01', dueDate: '2026-12-05', priority: 'Low', status: 'Completed', completion: 100, instructions: 'Archive approved statements only.', attachment: null, comments: [] },
]

export const managerAttendanceDemo = managerEmployeesDemo.map((employee, index) => ({ ...employee, date: '2026-12-11', checkIn: index === 2 ? null : index === 4 ? '09:12' : '08:55', checkOut: index === 2 ? null : '17:30', status: index === 2 ? 'On Approved Leave' : index === 3 ? 'Work From Home' : index === 4 ? 'Half Day' : 'Present', hours: index === 2 ? 0 : index === 4 ? 4 : 7.5 }))

export const managerQueriesDemo = [
  { id: 'QRY-DEMO-501', employeeId: 'EMP-DEMO-1003', employeeName: 'Kabir Shah', department: 'Engineering', subject: 'December payslip deduction', description: 'Could you clarify the insurance deduction shown on my salary statement?', category: 'Payslip Related', submittedAt: '2026-12-10T10:20:00', priority: 'Normal', status: 'New', messages: [] },
  { id: 'QRY-DEMO-502', employeeId: 'EMP-DEMO-1001', employeeName: 'Aarav Mehta', department: 'Finance', subject: 'Travel reimbursement status', description: 'I uploaded the receipts last week and would like to confirm the review status.', category: 'Expense Reimbursement', submittedAt: '2026-12-08T15:15:00', priority: 'High', status: 'In Progress', messages: [{ from: 'Manager (demo)', text: 'We are reviewing the submitted claim.', at: '2026-12-09T09:00:00' }] },
  { id: 'QRY-DEMO-503', employeeId: 'EMP-DEMO-1005', employeeName: 'Dev Patel', department: 'Sales', subject: 'Leave balance question', description: 'Please confirm how optional leave is counted in the annual balance.', category: 'Leave Application', submittedAt: '2026-12-06T11:00:00', priority: 'Low', status: 'Resolved', messages: [] },
]

export const managerExpenseDemo = [
  { id: 'EXP-DEMO-601', employeeId: 'EMP-DEMO-1001', employeeName: 'Aarav Mehta', category: 'Travel', description: 'Client site local transport', amount: 2850, submittedAt: '2026-12-09', status: 'Pending', receipt: 'travel-receipt-demo.pdf', remarks: '' },
  { id: 'EXP-DEMO-602', employeeId: 'EMP-DEMO-1002', employeeName: 'Maya Iyer', category: 'Meals', description: 'Operations workshop meal', amount: 4360, submittedAt: '2026-12-07', status: 'Approved', receipt: 'meal-invoice-demo.pdf', remarks: 'Sample approval' },
  { id: 'EXP-DEMO-603', employeeId: 'EMP-DEMO-1003', employeeName: 'Kabir Shah', category: 'Office purchases', description: 'Adapter and cables', amount: 1690, submittedAt: '2026-12-05', status: 'Rejected', receipt: 'office-receipt-demo.pdf', remarks: 'Missing project code (sample)' },
]

export const managerIncentivesDemo = [
  { id: 'INC-DEMO-701', employeeId: 'EMP-DEMO-1005', employeeName: 'Dev Patel', type: 'Quarterly sales incentive', amount: 24000, reason: 'Quarterly target attainment (sample)', status: 'Approved', paymentDate: '2026-11-28' },
  { id: 'INC-DEMO-702', employeeId: 'EMP-DEMO-1001', employeeName: 'Aarav Mehta', type: 'Project bonus', amount: 12000, reason: 'Project close support (sample)', status: 'Pending', paymentDate: null },
]

export const managerNoticesDemo = [
  { id: 'NOTICE-DEMO-801', title: 'Year-end close schedule', description: 'Please submit finance close materials by the published team deadline. This is an illustrative notice for the portal preview.', category: 'General Announcement', priority: 'Important', publishedAt: '2026-12-09T12:00:00', expiresAt: '2026-12-31', audience: 'Selected departments', departments: ['Finance', 'Operations'], employeeIds: [], attachment: null, publishedBy: 'Alex Morgan (demo)' },
  { id: 'NOTICE-DEMO-802', title: 'Sample holiday calendar reminder', description: 'Refer to the official HR calendar for confirmed holiday dates. This preview notice does not change company policy.', category: 'Holiday Notice', priority: 'Normal', publishedAt: '2026-12-05T09:00:00', expiresAt: '2026-12-30', audience: 'All employees', departments: [], employeeIds: [], attachment: 'holiday-schedule-demo.pdf', publishedBy: 'People Operations (demo)' },
]

export const managerCompanyDocumentsDemo = [
  { id: 'DOC-DEMO-901', name: 'FY 2026-27 Revenue Summary', category: 'Monthly revenue report', period: 'FY 2026-27', uploadedAt: '2026-12-08', uploadedBy: 'Finance (demo)', scope: 'company', status: 'Sample only' },
  { id: 'DOC-DEMO-902', name: 'Q2 Profit and Loss Statement', category: 'Profit and loss', period: 'Q2 2026', uploadedAt: '2026-11-30', uploadedBy: 'Finance (demo)', scope: 'company', status: 'Sample only' },
  { id: 'DOC-DEMO-903', name: 'Department Budget Overview', category: 'Budget report', period: 'FY 2026-27', uploadedAt: '2026-11-25', uploadedBy: 'Finance (demo)', scope: 'company', status: 'Sample only' },
]

export const managerPersonalSalaryDemo = monthNames.map((month, index) => {
  const year = index < 9 ? 2026 : 2027
  const gross = 210000
  const incentive = index === 3 ? 25000 : index === 9 ? 18000 : 0
  const deductions = 42000
  const paid = index < 8
  return { id: `MGR-PAY-${year}-${month}`, month, year, gross, basic: 105000, hra: 52500, allowances: 52500, incentive, deductions, net: gross + incentive - deductions, paid, status: paid ? 'Paid' : 'Scheduled', paymentDate: paid ? `${year}-${String(index < 9 ? index + 4 : index - 8).padStart(2, '0')}-28` : null }
})

export const managerMonthlyAttendanceDemo = Array.from({ length: 12 }, (_, index) => ({ month: monthNames[index].slice(0, 3), present: 18 + (index % 4), absent: index % 3, leaves: index % 2, wfh: 2 + (index % 3) }))

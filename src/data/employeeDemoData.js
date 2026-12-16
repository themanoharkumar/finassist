const profile = {
  name: 'Alex Morgan',
  employeeId: 'DEMO-EMP-1042',
  department: 'Finance',
  designation: 'Financial Analyst',
  avatarUrl: '',
  isDemo: true,
}

const makeRecord = ({ financialYear, month, date, paid = true, incentive = 0, bonus = 0, extraEarnings = 0 }) => {
  const earnings = {
    basic: 82000,
    hra: 24600,
    allowances: 14400,
    incentives: incentive,
    bonuses: bonus,
    other: extraEarnings,
  }
  const gross = Object.values(earnings).reduce((total, value) => total + value, 0)
  const deductions = {
    providentFund: 9840,
    professionalTax: 200,
    incomeTax: 12560 + Math.round((incentive + bonus + extraEarnings) * 0.1),
    other: 0,
  }
  const totalDeductions = Object.values(deductions).reduce((total, value) => total + value, 0)
  return {
    id: `${financialYear}-${month.toLowerCase().replaceAll(' ', '-')}`,
    financialYear,
    month,
    period: `${month} ${paid ? new Date(`${date}T12:00:00`).getFullYear() : (['January', 'February', 'March'].includes(month) ? Number(financialYear.slice(-2)) + 2000 : Number(financialYear.slice(3, 7)))}`,
    paymentDate: paid ? date : null,
    status: paid ? 'Paid' : 'Pending',
    gross,
    deductions,
    totalDeductions,
    netCredited: paid ? gross - totalDeductions : null,
    earnings,
    paid,
    payslipAvailable: paid,
  }
}

const fy2025_26 = [
  makeRecord({ financialYear: 'FY 2025-26', month: 'April', date: '2025-04-30' }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'May', date: '2025-05-30' }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'June', date: '2025-06-30' }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'July', date: '2025-07-31', incentive: 12000 }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'August', date: '2025-08-29', bonus: 8000 }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'September', date: '2025-09-30' }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'October', date: '2025-10-31' }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'November', date: '2025-11-28' }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'December', date: '2025-12-31' }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'January', date: '2026-01-30' }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'February', date: '2026-02-27', incentive: 6000 }),
  makeRecord({ financialYear: 'FY 2025-26', month: 'March', date: '2026-03-31', bonus: 10000 }),
]

const fy2026_27 = [
  makeRecord({ financialYear: 'FY 2026-27', month: 'April', date: '2026-04-30' }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'May', date: '2026-05-29' }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'June', date: '2026-06-30' }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'July', date: '2026-07-31', incentive: 12000 }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'August', date: '2026-08-31', bonus: 8000 }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'September', date: '2026-09-30' }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'October', date: '2026-10-30' }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'November', date: '2026-11-30' }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'December', date: '', paid: false }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'January', date: '', paid: false }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'February', date: '', paid: false }),
  makeRecord({ financialYear: 'FY 2026-27', month: 'March', date: '', paid: false }),
]

export const employeeProfileDemo = profile
export const financialYearsDemo = ['FY 2026-27', 'FY 2025-26']
export const salaryRecordsDemo = [...fy2026_27, ...fy2025_26]

export const noticesDemo = [
  { id: 'notice-1', title: 'Year-end tax declaration window is open', description: 'Submit your tax-saving investment declarations and supporting documents through the HR portal by 20 December. Contact HR if you need help with eligible proofs.', publisher: 'People Operations', publishedAt: '2026-12-10T09:15:00', priority: 'Urgent', read: false, attachment: 'Tax-declaration-guide.pdf' },
  { id: 'notice-2', title: 'December payroll schedule', description: 'The December payroll review will take place on 22 December. Please review your attendance and approved expense submissions before the cutoff.', publisher: 'Payroll Team', publishedAt: '2026-12-09T14:30:00', priority: 'Important', read: false, attachment: null },
  { id: 'notice-3', title: 'Finance team town hall', description: 'The quarterly finance town hall is scheduled for 18 December. The agenda and meeting link will be shared with the team.', publisher: 'Finance Manager', publishedAt: '2026-12-08T11:00:00', priority: 'Normal', read: true, attachment: 'Finance-townhall-agenda.pdf' },
]

export const tasksDemo = [
  { id: 'task-1', title: 'Reconcile November travel claims', description: 'Match submitted travel receipts against the corporate card statement.', assignedBy: 'Finance Manager', assignedAt: '2026-12-09', dueDate: '2026-12-12', priority: 'High', status: 'In Progress', instructions: 'Flag any duplicate receipts and add a note for unmatched entries.', comments: [], attachment: null },
  { id: 'task-2', title: 'Review vendor invoice batch', description: 'Check the Q4 vendor invoice batch for missing purchase order references.', assignedBy: 'Jordan Lee · Manager', assignedAt: '2026-12-08', dueDate: '2026-12-15', priority: 'Normal', status: 'Pending', instructions: 'Use the finance review checklist before submitting.', comments: [], attachment: null },
  { id: 'task-3', title: 'Prepare monthly close notes', description: 'Summarise outstanding reconciliations for the finance close meeting.', assignedBy: 'Finance Manager', assignedAt: '2026-12-02', dueDate: '2026-12-11', priority: 'Urgent', status: 'Pending', instructions: 'Include open items and their owners.', comments: [], attachment: null },
  { id: 'task-4', title: 'Archive October statements', description: 'Confirm October bank statements are filed in the finance workspace.', assignedBy: 'People Operations', assignedAt: '2026-12-01', dueDate: '2026-12-05', priority: 'Low', status: 'Completed', instructions: 'Archive only approved statements.', comments: [], attachment: null },
]

export const expensesDemo = [
  { id: 'exp-1', title: 'Client visit - local transport', category: 'Transportation', amount: 1850, date: '2026-12-08', paidBy: 'Employee · demo profile', method: 'Company card', receipt: 'local-transport-dec.pdf', status: 'Pending', approvedBy: null, scope: 'employee' },
  { id: 'exp-2', title: 'Finance team workshop meals', category: 'Food & accommodation', amount: 4260, date: '2026-12-03', paidBy: 'Employee · demo profile', method: 'Personal card', receipt: 'workshop-meals.pdf', status: 'Approved', approvedBy: 'Jordan Lee', scope: 'employee' },
  { id: 'exp-3', title: 'Office supply replenishment', category: 'Office purchases', amount: 3180, date: '2026-11-27', paidBy: 'Employee · demo profile', method: 'Company card', receipt: 'office-supplies.pdf', status: 'Rejected', approvedBy: 'Jordan Lee', scope: 'employee' },
  { id: 'company-exp-1', title: 'Office lease', category: 'Operations', amount: 285000, date: '2026-12-01', paidBy: 'Company', method: 'Bank transfer', receipt: 'lease-summary.pdf', status: 'Approved', approvedBy: 'Finance Controller', scope: 'authorized-company-demo' },
  { id: 'company-exp-2', title: 'Cloud platform subscription', category: 'Technology', amount: 48200, date: '2026-12-05', paidBy: 'Company', method: 'Corporate card', receipt: 'cloud-invoice.pdf', status: 'Approved', approvedBy: 'Finance Controller', scope: 'authorized-company-demo' },
  { id: 'company-exp-3', title: 'Equipment financing installment', category: 'Company liability', amount: 73500, date: '2026-12-06', paidBy: 'Company', method: 'Bank transfer', receipt: 'financing-summary.pdf', status: 'Approved', approvedBy: 'Finance Controller', scope: 'authorized-company-demo' },
  { id: 'company-exp-4', title: 'Operations supplies', category: 'Department expenses', amount: 19200, date: '2026-12-07', paidBy: 'Company', method: 'Purchase order', receipt: 'operations-order.pdf', status: 'Pending', approvedBy: null, scope: 'authorized-company-demo' },
]

export const activitiesDemo = [
  { id: 'activity-1', title: 'November salary credited', detail: 'Net amount credited to the demo employee account.', date: '2026-11-30T09:00:00', type: 'salary' },
  { id: 'activity-2', title: 'November payslip generated', detail: 'Your monthly salary statement is available.', date: '2026-11-30T09:05:00', type: 'payslip' },
  { id: 'activity-3', title: 'Task assigned: Reconcile travel claims', detail: 'Assigned by Finance Manager.', date: '2026-12-09T10:20:00', type: 'task' },
  { id: 'activity-4', title: 'Expense submitted for review', detail: 'Local transport claim · ₹1,850.', date: '2026-12-08T16:10:00', type: 'expense' },
  { id: 'activity-5', title: 'Financial document added', detail: 'FY2025-26 personal report sample.', date: '2026-12-07T13:40:00', type: 'document' },
]

export const personalDocumentsDemo = [
  { id: 'doc-1', name: 'Personal Financial Report FY2025-26.pdf', category: 'Annual report', financialYear: 'FY 2025-26', date: '2026-12-07', size: 'Demo report', status: 'Sample only' },
  { id: 'doc-2', name: 'November 2026 Payslip.pdf', category: 'Payslip', financialYear: 'FY 2026-27', date: '2026-11-30', size: 'Demo record', status: 'Available' },
]

import { Activity, ArrowDownRight, ArrowUpRight, Banknote, Building2, CalendarDays, ChartNoAxesCombined, FileText, IndianRupee, ShieldCheck, UsersRound, WalletCards } from 'lucide-react'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)

export default function DemoPortalPage({ role, section = 'dashboard' }) {
  if (role === 'employee') return <EmployeePortal section={section} />
  if (role === 'manager') return <ManagerPortal section={section} />
  return <AdministratorPortal section={section} />
}

function EmployeePortal({ section }) {
  const title = section === 'payslips' ? 'My payslips' : section === 'payments' ? 'Payment history' : 'Employee dashboard'
  return <div className="space-y-6"><PageHeading eyebrow="EMPLOYEE WORKSPACE" title={title} description="Your personal compensation overview and payment records." />
    <DemoNote>Sample employee profile only. This information is fictional and is not retrieved using the employee ID entered on the demo login page. A backend must verify identity and enforce access to the authenticated employee’s own records.</DemoNote>
    {section === 'payslips' ? <Payslips /> : section === 'payments' ? <Payments /> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><SummaryCard icon={Banknote} title="Monthly gross salary" value={money(125000)} note="Illustrative sample amount" tone="indigo" /><SummaryCard icon={WalletCards} title="Estimated take-home" value={money(98600)} note="Sample after deductions" tone="emerald" /><SummaryCard icon={CalendarDays} title="Next sample payday" value="31 Dec 2026" note="Example payroll schedule" tone="amber" /></div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">Recent payslips</h2><p className="mt-1 text-xs text-slate-500">Sample records for the current demo profile</p></div><FileText className="text-slate-400" size={19} /></div><PayslipRows limit={3} /></section>
      <Payments compact />
    </>}
  </div>
}

function Payslips() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-900">Available payslips</h2><p className="mt-1 text-xs text-slate-500">Monthly salary statements · demo data</p><div className="mt-4"><PayslipRows /></div></section>
}

function PayslipRows({ limit }) {
  const payslips = [
    { month: 'November 2026', date: '30 Nov 2026', net: 98600 },
    { month: 'October 2026', date: '31 Oct 2026', net: 98600 },
    { month: 'September 2026', date: '30 Sep 2026', net: 97200 },
    { month: 'August 2026', date: '31 Aug 2026', net: 97200 },
  ].slice(0, limit)
  return <div className="divide-y divide-slate-100">{payslips.map((payslip) => <div key={payslip.month} className="flex flex-wrap items-center gap-3 py-3"><span className="grid size-9 place-items-center rounded-xl bg-rose-50 text-rose-600"><FileText size={17} /></span><div className="min-w-0 flex-1"><p className="text-sm font-medium text-slate-800">{payslip.month} payslip</p><p className="mt-0.5 text-xs text-slate-400">Issued {payslip.date}</p></div><span className="text-sm font-semibold text-slate-800">{money(payslip.net)}</span><span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">Paid</span></div>)}</div>
}

function Payments({ compact = false }) {
  const payments = [
    { date: '30 Nov 2026', description: 'November salary', amount: 98600 },
    { date: '31 Oct 2026', description: 'October salary', amount: 98600 },
    { date: '30 Sep 2026', description: 'September salary', amount: 97200 },
  ]
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">{compact ? 'Recent payment history' : 'Salary payment history'}</h2><p className="mt-1 text-xs text-slate-500">Recent deposits · sample data</p></div><WalletCards className="text-slate-400" size={19} /></div><div className="divide-y divide-slate-100">{payments.map((payment) => <div key={payment.date} className="flex items-center gap-3 py-3"><span className="grid size-8 place-items-center rounded-full bg-emerald-50 text-emerald-600"><ArrowDownRight size={16} /></span><div className="flex-1"><p className="text-sm font-medium text-slate-800">{payment.description}</p><p className="text-xs text-slate-400">{payment.date} · Demo bank transfer</p></div><span className="text-sm font-semibold text-emerald-700">+{money(payment.amount)}</span></div>)}</div></section>
}

function ManagerPortal({ section }) {
  const pageNames = { dashboard: 'Manager dashboard', employees: 'Employee management', payroll: 'Payroll management', reports: 'Company financial reports', analytics: 'Company analytics' }
  return <div className="space-y-6"><PageHeading eyebrow="MANAGER WORKSPACE" title={pageNames[section] || pageNames.dashboard} description="Company-wide tools and financial summaries · sample preview." /><DemoNote>All figures and people shown here are fictional demo records. The backend must authenticate managers and authorize each company resource before returning real payroll or financial data.</DemoNote>
    {section === 'employees' ? <EmployeeDirectory /> : section === 'payroll' ? <PayrollSummary /> : section === 'reports' ? <ManagerReports /> : section === 'analytics' ? <ManagerAnalytics /> : <ManagerHome />}
  </div>
}

function ManagerHome() {
  return <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard icon={UsersRound} title="Active employees" value="128" note="Sample company roster" tone="indigo" /><SummaryCard icon={Banknote} title="Monthly payroll" value={money(4380000)} note="Illustrative payroll total" tone="emerald" /><SummaryCard icon={IndianRupee} title="Annual revenue" value={money(12400000)} note="Sample FY2026 figure" tone="violet" /><SummaryCard icon={ChartNoAxesCombined} title="Operating margin" value="32.3%" note="Calculated sample figure" tone="amber" /></div><div className="grid gap-5 xl:grid-cols-2"><EmployeeDirectory compact /><PayrollSummary compact /></div></>
}

function EmployeeDirectory({ compact = false }) {
  const employees = [
    ['Morgan Lee', 'Finance', 'Active'], ['Jamie Patel', 'Operations', 'Active'], ['Riley Chen', 'Engineering', 'On leave'], ['Jordan Singh', 'People', 'Active'],
  ].slice(0, compact ? 3 : 4)
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">{compact ? 'Employee overview' : 'Employee directory'}</h2><p className="mt-1 text-xs text-slate-500">Fictional sample staff · no salary detail shown</p></div><UsersRound size={18} className="text-slate-400" /></div><div className="divide-y divide-slate-100">{employees.map(([name, department, status]) => <div key={name} className="flex items-center gap-3 py-3"><span className="grid size-9 place-items-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">{name.split(' ').map((part) => part[0]).join('')}</span><div className="flex-1"><p className="text-sm font-medium text-slate-800">{name}</p><p className="text-xs text-slate-400">{department}</p></div><span className={`text-xs font-medium ${status === 'Active' ? 'text-emerald-700' : 'text-amber-700'}`}>{status}</span></div>)}</div></section>
}

function PayrollSummary({ compact = false }) {
  const rows = [['Monthly payroll', money(4380000)], ['Benefits & allowances', money(520000)], ['Payroll tax estimate', money(384000)]]
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">{compact ? 'Payroll overview' : 'Payroll summary'}</h2><p className="mt-1 text-xs text-slate-500">Illustrative monthly figures</p></div><Banknote size={18} className="text-slate-400" /></div><div className="divide-y divide-slate-100">{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-2 py-3 text-sm"><span className="text-slate-500">{label}</span><span className="font-semibold text-slate-800">{value}</span></div>)}</div><p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">Sample totals only. No employee compensation records are loaded in this preview.</p></section>
}

function ManagerReports() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-900">Company report overview</h2><p className="mt-1 text-xs text-slate-500">Example report status from a fictional company workspace</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{[['FY2026 Annual Report', 'Processed'], ['Q3 Income Statement', 'Processed'], ['Q3 Cash Flow Statement', 'Processing'], ['FY2025 Balance Sheet', 'Processed']].map(([name, state]) => <div key={name} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><FileText size={18} className="text-indigo-500" /><span className="flex-1 text-sm text-slate-700">{name}</span><span className={`text-[10px] font-semibold ${state === 'Processed' ? 'text-emerald-700' : 'text-amber-700'}`}>{state}</span></div>)}</div></section>
}

function ManagerAnalytics() {
  return <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><SummaryCard icon={Banknote} title="Revenue · FY2026" value={money(12400000)} note="Sample annual total" tone="indigo" /><SummaryCard icon={ArrowUpRight} title="Net profit · FY2026" value={money(4000000)} note="Revenue less expenses" tone="emerald" /><SummaryCard icon={ArrowDownRight} title="Expenses · FY2026" value={money(8400000)} note="Sample annual total" tone="amber" /></section>
}

function AdministratorPortal({ section }) {
  const pageNames = { dashboard: 'Administrator dashboard', users: 'User management', roles: 'Role management', company: 'Company account', activity: 'System activity' }
  return <div className="space-y-6"><PageHeading eyebrow="ADMINISTRATOR WORKSPACE" title={pageNames[section] || pageNames.dashboard} description="Account and system controls · sample preview." /><DemoNote>This is a visual demo only. User, role, company, and activity data are fictional. Actual admin APIs must verify JWT claims and enforce permissions on the server.</DemoNote>
    {section === 'users' ? <AdminUsers /> : section === 'roles' ? <AdminRoles /> : section === 'company' ? <CompanyAccount /> : section === 'activity' ? <SystemActivity /> : <AdminHome />}
  </div>
}

function AdminHome() {
  return <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard icon={UsersRound} title="Demo users" value="136" note="Across sample roles" tone="indigo" /><SummaryCard icon={ShieldCheck} title="Roles configured" value="3" note="Employee · Manager · Admin" tone="emerald" /><SummaryCard icon={Building2} title="Company account" value="Active" note="Sample workspace status" tone="violet" /><SummaryCard icon={Activity} title="Recent events" value="24" note="Last 7 days · sample" tone="amber" /></div><div className="grid gap-5 xl:grid-cols-2"><AdminUsers compact /><SystemActivity compact /></div></>
}

function AdminUsers({ compact = false }) {
  const users = [['Alex Morgan', 'Employee', 'Active'], ['Taylor Brooks', 'Manager', 'Active'], ['Casey Jordan', 'Administrator', 'Active'], ['Sam Rivera', 'Employee', 'Invited']].slice(0, compact ? 3 : 4)
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">{compact ? 'User overview' : 'Users'}</h2><p className="mt-1 text-xs text-slate-500">Mock directory</p></div><UsersRound size={18} className="text-slate-400" /></div><div className="divide-y divide-slate-100">{users.map(([name, role, state]) => <div key={name} className="flex items-center gap-3 py-3"><span className="grid size-9 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">{name.split(' ').map((part) => part[0]).join('')}</span><span className="flex-1 text-sm font-medium text-slate-800">{name}</span><span className="text-xs text-slate-500">{role}</span><span className={`text-[10px] font-semibold ${state === 'Active' ? 'text-emerald-700' : 'text-amber-700'}`}>{state}</span></div>)}</div></section>
}

function AdminRoles() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-900">Role templates</h2><p className="mt-1 text-xs text-slate-500">Preview role descriptions. These selections do not grant permissions.</p><div className="mt-4 grid gap-3 md:grid-cols-3">{[['Employee', 'Personal salary and payslip views'], ['Manager', 'Company operations and reporting'], ['Administrator', 'Workspace and system settings']].map(([role, description]) => <div key={role} className="rounded-xl border border-slate-200 p-4"><ShieldCheck size={18} className="text-indigo-600" /><p className="mt-3 text-sm font-semibold text-slate-800">{role}</p><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div>)}</div></section>
}

function CompanyAccount() {
  return <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Building2 size={20} /></span><div><h2 className="font-semibold text-slate-900">FinAssist Sample Company</h2><p className="mt-1 text-xs text-slate-500">Company account · demo status</p></div></div><dl className="mt-5 divide-y divide-slate-100">{[['Workspace status', 'Active (sample)'], ['Workspace ID', 'DEMO-ORG-001'], ['Region', 'India · INR'], ['Data connection', 'Not connected']].map(([key, value]) => <div key={key} className="flex justify-between gap-3 py-3 text-sm"><dt className="text-slate-500">{key}</dt><dd className="font-medium text-slate-800">{value}</dd></div>)}</dl></section>
}

function SystemActivity({ compact = false }) {
  const events = [['Manager dashboard preview opened', 'Today · 10:42 AM'], ['Sample financial report viewed', 'Today · 9:16 AM'], ['Demo role page selected', 'Yesterday · 4:28 PM'], ['Workspace settings previewed', 'Yesterday · 2:03 PM']].slice(0, compact ? 3 : 4)
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">{compact ? 'Recent activity' : 'System activity'}</h2><p className="mt-1 text-xs text-slate-500">Sample event list · no audit backend connected</p></div><Activity size={18} className="text-slate-400" /></div><div className="divide-y divide-slate-100">{events.map(([event, date]) => <div key={event} className="flex gap-3 py-3"><span className="mt-1 size-2 shrink-0 rounded-full bg-indigo-400" /><div><p className="text-sm text-slate-700">{event}</p><p className="mt-0.5 text-xs text-slate-400">{date}</p></div></div>)}</div></section>
}

function PageHeading({ eyebrow, title, description }) {
  return <header><p className="text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">{eyebrow}</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1><p className="mt-1 text-sm text-slate-500">{description}</p></header>
}

function DemoNote({ children }) {
  return <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><ShieldCheck size={16} className="mt-0.5 shrink-0" /><p>{children}</p></div>
}

function SummaryCard({ icon: Icon, title, value, note, tone = 'indigo' }) {
  const tones = { indigo: 'bg-indigo-50 text-indigo-700', emerald: 'bg-emerald-50 text-emerald-700', violet: 'bg-violet-50 text-violet-700', amber: 'bg-amber-50 text-amber-700' }
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100/60"><div className="flex items-center justify-between gap-3"><p className="text-sm font-medium text-slate-500">{title}</p><span className={`grid size-9 place-items-center rounded-xl ${tones[tone]}`}><Icon size={17} /></span></div><p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-400">{note}</p></article>
}

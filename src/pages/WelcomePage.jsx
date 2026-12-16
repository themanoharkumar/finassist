import { Link } from 'react-router-dom'
import { BriefcaseBusiness, ShieldCheck, UserRound } from 'lucide-react'

const portals = [
  {
    id: 'employee',
    title: 'Employee',
    description: 'Payslips, attendance check-in, leave requests, tasks, expense claims, and personal assistant.',
    login: '/login/employee',
    demo: '/demo/employee/dashboard',
    Icon: UserRound,
  },
  {
    id: 'manager',
    title: 'Manager',
    description: 'Team roster, payroll overview, leave approvals, employee queries, and department reports.',
    login: '/login/manager',
    demo: '/demo/manager/dashboard',
    Icon: BriefcaseBusiness,
  },
  {
    id: 'administrator',
    title: 'Administrator',
    description: 'Directory controls, departments, payroll runs, expense ledger, projects, and organization settings.',
    login: '/login/administrator',
    demo: '/demo/administrator/dashboard',
    Icon: ShieldCheck,
  },
]

export default function WelcomePage() {
  return (
    <div className="coral-desk min-h-screen text-[var(--color-ink)]">
      <header className="mx-auto flex max-w-[var(--container-max)] items-center justify-between px-6 py-5 sm:px-10">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-[var(--color-board)] text-xs font-semibold text-[var(--color-board-type)]">
            FA
          </span>
          <span className="text-base font-semibold tracking-tight">FinAssist AI</span>
        </Link>
        <nav aria-label="Account links" className="flex items-center gap-3">
          <Link to="/register" className="coral-btn coral-btn-secondary">
            Create account
          </Link>
        </nav>
      </header>

      <main className="mx-auto grid max-w-[var(--container-max)] items-center gap-12 px-6 py-10 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:py-16">
        <section>
          <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--color-ink)] sm:text-5xl">
            Company finances, kept in one ledger.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-[var(--color-muted)]">
            Sign in to your role workspace for payroll, expenses, attendance, leaves, and live database queries.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login/employee" className="coral-btn coral-btn-primary">
              Sign in to workspace
            </Link>
            <Link to="/demo/administrator/dashboard" className="coral-btn coral-btn-secondary">
              Explore sample ledger
            </Link>
          </div>
          <p className="mt-6 text-xs text-[var(--color-muted)]">
            Need help signing in?{' '}
            <Link to="/forgot-password/employee" className="underline underline-offset-4 hover:text-[var(--color-accent-text)]">
              Account recovery
            </Link>
          </p>
        </section>

        <section aria-label="Choose a role portal" className="coral-stationery overflow-hidden">
          <div className="border-b border-[var(--color-rule)] bg-[var(--color-paper)] px-6 py-3.5">
            <p className="text-xs font-medium text-[var(--color-muted)]">Select workspace role</p>
          </div>
          <div className="divide-y divide-[var(--color-rule)]">
            {portals.map(({ id, title, description, login, demo, Icon }) => (
              <article key={id} className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <Icon size={17} strokeWidth={1.75} className="shrink-0 text-[var(--color-ink-2)]" />
                    <h2 className="text-base font-semibold text-[var(--color-ink)]">{title}</h2>
                  </div>
                  <p className="mt-1.5 max-w-sm text-sm text-[var(--color-muted)]">{description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link to={demo} aria-label={`Preview ${title} Portal`} className="coral-btn coral-btn-secondary">
                    Preview
                  </Link>
                  <Link to={login} aria-label={`Sign in to ${title} Portal`} className="coral-btn coral-btn-primary">
                    Sign in
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

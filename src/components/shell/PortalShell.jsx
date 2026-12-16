import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BadgeIndianRupee,
  BarChart3,
  Building2,
  CalendarCheck,
  ClipboardList,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  ReceiptIndianRupee,
  Settings,
  Sparkles,
  UserRound,
  UsersRound,
  Wallet,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'

const navByRole = {
  employee: [
    { label: 'Overview', to: 'dashboard', icon: LayoutDashboard },
    { label: 'AI Assistant', to: 'assistant', icon: Sparkles },
    { label: 'Payslips', to: 'payslips', icon: ReceiptIndianRupee },
    { label: 'Attendance & Leaves', to: 'attendance', icon: CalendarCheck },
    { label: 'Tasks', to: 'tasks', icon: ClipboardList },
    { label: 'Expenses', to: 'expenses', icon: BadgeIndianRupee },
    { label: 'Queries', to: 'queries', icon: MessageSquareText },
    { label: 'Documents', to: 'documents', icon: FileText },
    { label: 'Profile', to: 'profile', icon: UserRound },
  ],
  manager: [
    { label: 'Overview', to: 'dashboard', icon: LayoutDashboard },
    { label: 'AI Assistant', to: 'assistant', icon: Sparkles },
    { label: 'Team roster', to: 'employees', icon: UsersRound },
    { label: 'Payroll', to: 'payroll', icon: ReceiptIndianRupee },
    { label: 'Attendance & Leaves', to: 'attendance', icon: CalendarCheck },
    { label: 'Tasks', to: 'tasks', icon: ClipboardList },
    { label: 'Projects', to: 'projects', icon: FolderKanban },
    { label: 'Queries', to: 'queries', icon: MessageSquareText },
    { label: 'Documents', to: 'documents', icon: FileText },
    { label: 'Reports', to: 'reports', icon: BarChart3 },
    { label: 'Personal finance', to: 'personal-finance', icon: Wallet },
    { label: 'Profile', to: 'profile', icon: UserRound },
  ],
  administrator: [
    { label: 'Overview', to: 'dashboard', icon: LayoutDashboard },
    { label: 'AI Assistant', to: 'assistant', icon: Sparkles },
    { label: 'Employees', to: 'employees', icon: UsersRound },
    { label: 'Departments', to: 'departments', icon: Building2 },
    { label: 'Payroll', to: 'payroll', icon: ReceiptIndianRupee },
    { label: 'Finance & Expenses', to: 'finance', icon: BadgeIndianRupee },
    { label: 'Attendance & Leaves', to: 'attendance', icon: CalendarCheck },
    { label: 'Tasks', to: 'tasks', icon: ClipboardList },
    { label: 'Projects', to: 'projects', icon: FolderKanban },
    { label: 'Queries', to: 'queries', icon: MessageSquareText },
    { label: 'Documents', to: 'documents', icon: FileText },
    { label: 'Reports', to: 'reports', icon: BarChart3 },
    { label: 'Settings', to: 'settings', icon: Settings },
  ],
}

const roleLabels = {
  employee: 'Employee workspace',
  manager: 'Manager workspace',
  administrator: 'Administrator workspace',
}

function initials(name) {
  return String(name || 'U')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U'
}

export default function PortalShell({ role }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const isDemo = pathname.startsWith('/demo/')
  const base = isDemo ? `/demo/${role}` : `/${role}`
  const links = navByRole[role] || navByRole.employee
  const displayName = isDemo ? `${role.charAt(0).toUpperCase() + role.slice(1)} preview` : (user?.name || role)

  const handleSignOut = async () => {
    setDrawerOpen(false)
    if (!isDemo) await logout()
    navigate('/')
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-[var(--shell-topbar)] items-center justify-between border-b border-[var(--color-rule)] px-4">
        <NavLink to={`${base}/dashboard`} onClick={() => setDrawerOpen(false)} className="flex items-center gap-2.5 text-[var(--color-ink)]">
          <span className="grid size-7 place-items-center rounded-md bg-[var(--color-board)] text-xs font-semibold text-[var(--color-board-type)]">
            FA
          </span>
          <span className="text-sm font-semibold tracking-tight">FinAssist AI</span>
        </NavLink>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
          className="coral-btn coral-btn-ghost min-h-8 px-2 lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      <nav aria-label={`${role} navigation`} className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {links.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={`${base}/${to}`}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex min-h-9 items-center gap-2.5 rounded-md px-3 text-sm transition-colors ${
                isActive
                  ? 'bg-[var(--color-cotton)] font-medium text-[var(--color-ink)] shadow-[0_0_0_1px_var(--color-rule)]'
                  : 'text-[var(--color-muted)] hover:bg-[var(--color-paper-3)] hover:text-[var(--color-ink)]'
              }`
            }
          >
            <Icon size={16} strokeWidth={1.75} className="shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[var(--color-rule)] p-3">
        <div className="mb-2 flex items-center gap-2.5 px-2 py-1">
          <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[var(--color-rule-2)] bg-[var(--color-cotton)] text-xs font-semibold text-[var(--color-ink)]">
            {initials(displayName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[var(--color-ink)]">{displayName}</p>
            <p className="truncate text-xs text-[var(--color-muted)]">{isDemo ? 'Preview mode' : (user?.email || role)}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="coral-btn coral-btn-secondary w-full justify-start"
        >
          <LogOut size={15} />
          <span>{isDemo ? 'Exit preview' : 'Sign out'}</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)] lg:flex">
      <aside className="sticky top-0 hidden h-screen w-[var(--shell-sidebar)] shrink-0 border-r border-[var(--color-rule)] bg-[var(--color-paper-2)] lg:block">
        {sidebarContent}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss navigation backdrop"
            className="fixed inset-0 bg-black/30"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 h-full w-[min(280px,84vw)] border-r border-[var(--color-rule)] bg-[var(--color-paper-2)] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[var(--shell-topbar)] items-center justify-between gap-3 border-b border-[var(--color-rule)] bg-[var(--color-paper)] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="coral-btn coral-btn-secondary min-h-9 px-2.5 lg:hidden"
            >
              <Menu size={17} />
            </button>
            <p className="truncate text-sm font-medium text-[var(--color-ink-2)]">{roleLabels[role]}</p>
          </div>
          <div className="flex items-center gap-2">
            {isDemo && (
              <span className="coral-stamp coral-stamp-warn">Sample data preview</span>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="coral-btn coral-btn-ghost min-h-8 px-2.5 text-xs lg:hidden"
            >
              <LogOut size={14} />
              <span>{isDemo ? 'Exit' : 'Sign out'}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

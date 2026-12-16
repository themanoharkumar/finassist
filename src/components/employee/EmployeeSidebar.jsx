import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { BadgeIndianRupee, BriefcaseBusiness, CalendarCheck, ChevronLeft, ChevronRight, ClipboardList, FileText, LayoutDashboard, LogOut, ReceiptIndianRupee, Settings, Sparkles } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'

const links = [
  { label: 'Dashboard', to: '/demo/employee/dashboard', icon: LayoutDashboard },
  { label: 'Payslips', to: '/demo/employee/payslips', icon: ReceiptIndianRupee },
  { label: 'Attendance & Holidays', to: '/demo/employee/attendance', icon: CalendarCheck },
  { label: 'Tasks', to: '/demo/employee/tasks', icon: ClipboardList },
  { label: 'Expenses', to: '/demo/employee/expenses', icon: BadgeIndianRupee },
  { label: 'Financial Documents', to: '/demo/employee/documents', icon: FileText },
]

export default function EmployeeSidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const isDemo = useLocation().pathname.startsWith('/demo/')
  const base = isDemo ? '/demo/employee' : '/employee'
  const name = isDemo ? 'Employee (demo)' : (user?.name || 'Employee')
  const leaveDemo = async () => { await logout(); navigate('/') }
  return <aside className={`employee-sidebar ${collapsed ? 'w-[76px]' : 'w-[264px]'} sticky top-0 hidden h-screen shrink-0 flex-col bg-white text-slate-700 transition-[width] duration-200 lg:flex`}>
    <div className={`relative flex h-[76px] items-center ${collapsed ? 'justify-center' : 'gap-3 px-5 pr-10'}`}>
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-sky-500 text-white shadow-lg shadow-violet-500/25"><BriefcaseBusiness size={20} /></div>
      {!collapsed && <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-800">FinAssist <span className="text-emerald-600">AI</span></p><p className="text-xs text-slate-500">Employee Portal</p></div>}
      <button type="button" onClick={() => setCollapsed(!collapsed)} className="absolute right-2 top-6 hidden rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 xl:block" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</button>
    </div>
    <div className={`${collapsed ? 'px-3' : 'px-4'} pb-5`}>
      {isDemo && <NavLink to={`${base}/assistant`} title="Personal AI Assistant" className="group block rounded-2xl bg-gradient-to-r from-violet-100 to-sky-100 p-[1px] shadow-sm"><span className={`flex min-h-[58px] items-center ${collapsed ? 'justify-center' : 'gap-3 px-3'} rounded-2xl border border-violet-100 bg-white transition group-hover:bg-violet-50`}><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 text-white shadow-sm"><Sparkles size={20} /></span>{!collapsed && <span><span className="block text-sm font-semibold text-slate-800">Personal AI</span><span className="block text-[11px] text-violet-700">Financial assistant</span></span>}</span></NavLink>}
    </div>
    {!collapsed && <p className="px-6 pb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">Workspace</p>}
    <nav className={`${collapsed ? 'px-3' : 'px-4'} space-y-1`}>{links.map(({ label, to, icon: Icon }) => { const path = to.substring('/demo/employee'.length); return <NavLink key={to} to={`${base}${path}`} title={collapsed ? label : undefined} className={({ isActive }) => `flex min-h-11 items-center ${collapsed ? 'justify-center' : 'gap-3 px-3'} rounded-xl text-sm transition ${isActive ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-800'}`}><Icon size={18} />{!collapsed && label}</NavLink> })}</nav>
    <div className="mt-auto border-t border-slate-200 p-4">
      <NavLink to={`${base}/profile`} title={collapsed ? 'Profile settings' : undefined} className={({ isActive }) => `mb-3 flex items-center ${collapsed ? 'justify-center' : 'gap-3'} rounded-xl p-2 transition ${isActive ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}><span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-200 to-sky-200 text-sm font-bold text-emerald-900">{name.trim().split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'E'}</span>{!collapsed && <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-800">{name}</span>{isDemo && <span className="block truncate text-xs text-slate-500">Financial Analyst</span>}</span>}</NavLink>
      {!collapsed && <NavLink to={`${base}/profile`} className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800"><Settings size={16} />Profile settings</NavLink>}
      <button type="button" onClick={leaveDemo} title={collapsed ? 'Sign out' : undefined} className={`flex w-full items-center ${collapsed ? 'justify-center' : 'gap-3 px-3'} rounded-lg py-2 text-xs text-slate-500 hover:bg-rose-50 hover:text-rose-700`}><LogOut size={16} />{!collapsed && (isDemo ? 'Exit demonstration' : 'Sign out')}</button>
    </div>
  </aside>
}

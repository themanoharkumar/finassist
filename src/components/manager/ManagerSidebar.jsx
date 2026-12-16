import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Banknote, BriefcaseBusiness, CalendarCheck, ChevronLeft, ChevronRight, ClipboardList, FileText, LayoutDashboard, LogOut, Settings, Sparkles, Wallet } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import { managerProfileDemo } from '../../data/managerDemoData.js'

const navigation = [
  ['Dashboard', '/demo/manager/dashboard', LayoutDashboard],
  ['Employee Salary Management', '/demo/manager/employees', Banknote],
  ['Tasks Management', '/demo/manager/tasks', ClipboardList],
  ['Attendance & Leaves', '/demo/manager/attendance', CalendarCheck],
  ['Financial Documents', '/demo/manager/documents', FileText],
  ['My Personal Finance', '/demo/manager/personal-finance', Wallet],
]

export default function ManagerSidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const { user, logout: signOut } = useAuth()
  const navigate = useNavigate()
  const isDemo = useLocation().pathname.startsWith('/demo/')
  const base = isDemo ? '/demo/manager' : '/manager'
  const managerName = user?.name || (isDemo ? managerProfileDemo.name : 'Manager')
  const initials = managerName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  const logout = async () => { await signOut(); navigate('/') }

  return <aside className={`manager-sidebar ${collapsed ? 'w-[76px]' : 'w-[278px]'} sticky top-0 hidden h-screen shrink-0 flex-col bg-white text-slate-700 transition-[width] duration-200 lg:flex`}>
    <div className={`relative flex h-[76px] items-center ${collapsed ? 'justify-center' : 'gap-3 px-5'}`}><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/20"><BriefcaseBusiness size={21} /></span>{!collapsed && <div><p className="text-sm font-bold text-slate-800">FinAssist <span className="text-emerald-600">AI</span></p><p className="text-xs text-slate-500">Manager Portal</p></div>}<button onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="absolute right-2 top-6 rounded-md p-1 text-slate-400 hover:bg-slate-100">{collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}</button></div>
    {isDemo && <div className={`${collapsed ? 'px-3' : 'px-4'} pb-5`}><NavLink to={`${base}/assistant`} title="AI Company Financial Assistant" className="group block rounded-2xl bg-gradient-to-r from-violet-100 to-sky-100 p-[1px] shadow-sm"><span className={`flex min-h-[58px] items-center rounded-2xl border border-violet-100 bg-white transition group-hover:bg-violet-50 ${collapsed ? 'justify-center' : 'gap-3 px-3'}`}><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 text-white"><Sparkles size={19} /></span>{!collapsed && <span><span className="block text-sm font-semibold text-slate-800">AI Assistant</span><span className="block text-[10px] text-violet-700">Company finance copilot</span></span>}</span></NavLink></div>}
    {!collapsed && <p className="px-6 pb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">Management</p>}
    <nav className={`${collapsed ? 'px-3' : 'px-4'} space-y-1`} aria-label="Manager portal navigation">{navigation.map(([label, to, Icon]) => <NavLink key={to} to={`${base}${to.substring('/demo/manager'.length)}`} title={collapsed ? label : undefined} className={({ isActive }) => `flex min-h-11 items-center rounded-xl text-sm transition ${collapsed ? 'justify-center' : 'gap-3 px-3'} ${isActive ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-800'}`}><Icon size={17} />{!collapsed && <span className="leading-tight">{label}</span>}</NavLink>)}</nav>
    <div className="mt-auto border-t border-slate-200 p-4"><NavLink to={`${base}/profile`} title={collapsed ? 'Profile settings' : undefined} className="mb-2 flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-200 to-sky-200 text-xs font-bold text-emerald-900">{initials}</span>{!collapsed && <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-800">{managerName}</span>{isDemo && <span className="block truncate text-[10px] text-slate-500">{managerProfileDemo.designation}</span>}</span>}</NavLink>{!collapsed && <NavLink to={`${base}/profile`} className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-slate-500 hover:bg-slate-50 hover:text-slate-800"><Settings size={15} />Profile settings</NavLink>}<button onClick={logout} title={collapsed ? 'Logout' : undefined} className={`flex w-full items-center rounded-lg py-2 text-xs text-slate-500 hover:bg-rose-50 hover:text-rose-700 ${collapsed ? 'justify-center' : 'gap-3 px-3'}`}><LogOut size={15} />{!collapsed && (isDemo ? 'Exit demonstration' : 'Logout')}</button></div>
  </aside>
}

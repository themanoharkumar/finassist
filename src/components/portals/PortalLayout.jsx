import { ArrowLeft, Building2, ChartNoAxesCombined, FileText, LayoutDashboard, LogOut, ShieldAlert, Sparkles, UsersRound, Banknote, Landmark, FolderKanban, UserRoundCog } from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'

const portalConfig = {
  employee: { title: 'Employee Portal', links: [['Dashboard', '/dashboard', LayoutDashboard], ['Payslips', '/payslips', FileText], ['Payment History', '/payments', Banknote]] },
  manager: { title: 'Manager Portal', links: [['Dashboard', '/dashboard', LayoutDashboard], ['Employees', '/employees', UsersRound], ['Payroll', '/payroll', Banknote], ['Financial Reports', '/reports', FileText], ['Analytics', '/analytics', ChartNoAxesCombined]] },
  administrator: { title: 'Administrator Portal', links: [['Dashboard', '/dashboard', LayoutDashboard], ['Company Finance', '/finance', Landmark], ['Departments', '/departments', Building2], ['Projects', '/projects', FolderKanban], ['Company Reports', '/reports', FileText]] },
}

export default function PortalLayout({ role }) {
  const config = portalConfig[role]
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const isDemo = pathname.startsWith('/demo/')
  const base = isDemo ? `/demo/${role}` : `/${role}`
  const displayName = isDemo ? (isAdmin ? 'Alex Morgan' : `${role} (demo)`) : (user?.name || role)
  const currentPage = config.links.find(([, path]) => pathname === `${base}${path}`)?.[0] || (pathname.endsWith('/settings') ? 'Profile settings' : 'Organization workspace')
  const signOut = async () => { await logout(); navigate('/') }
  const isAdmin = role === 'administrator'

  return <div className={`${isAdmin ? 'administrator-portal ' : ''}flex min-h-screen bg-slate-50 ${role}-portal`}>
    <aside className={`${isAdmin ? 'administrator-sidebar ' : ''}sticky top-0 flex h-screen w-16 shrink-0 flex-col p-2 sm:w-20 sm:p-3 md:w-64 md:p-5 ${isAdmin ? 'bg-[#101a32] text-slate-100' : 'bg-white text-slate-700'}`}>
      <div className="mb-6 flex items-center justify-center gap-3 md:justify-start"><span className={`grid size-10 shrink-0 place-items-center rounded-xl text-white ${isAdmin ? 'bg-gradient-to-br from-violet-500 to-blue-500 shadow-lg shadow-violet-500/25' : 'bg-emerald-600'}`}><Building2 size={21} /></span><span className="hidden md:block"><strong className={`block text-sm ${isAdmin ? 'text-white' : 'text-slate-900'}`}>FinAssist AI</strong><span className="text-xs text-slate-400">{config.title}</span></span></div>
      {isDemo && isAdmin && <NavLink to={`${base}/assistant`} title="AI Assistant" className="mb-6 flex items-center justify-center gap-3 rounded-2xl border border-violet-400/50 bg-gradient-to-r from-violet-600 to-blue-600 p-3 text-white shadow-lg shadow-blue-950/30 md:justify-start"><span className="grid size-9 place-items-center rounded-xl bg-white/15"><Sparkles size={19} /></span><span className="hidden text-left md:block"><strong className="block text-sm">AI Assistant</strong><span className="text-[11px] text-blue-100">Organization intelligence</span></span></NavLink>}
      <p className="mb-3 hidden px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 md:block">Management</p>
      <nav className="flex-1 space-y-1" aria-label={`${config.title} navigation`}>{config.links.map(([label, path, Icon]) => <NavLink key={path} to={`${base}${path}`} end={path === '/dashboard'} title={label} className={({ isActive }) => `flex items-center justify-center gap-3 rounded-xl px-3 py-3 text-sm transition md:justify-start md:px-4 ${isActive ? (isAdmin ? 'bg-blue-500/20 font-semibold text-white ring-1 ring-blue-300/30' : 'bg-emerald-700 font-semibold text-white') : (isAdmin ? 'text-slate-300 hover:bg-white/10 hover:text-white' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-800')}`}><Icon size={18} /><span className="hidden md:inline">{label}</span></NavLink>)}</nav>
      {isDemo && isAdmin && <div className="mb-3 hidden border-t border-white/10 pt-4 md:block"><p className="font-semibold text-white">Alex Morgan</p><p className="text-xs text-slate-400">FinAssist Technologies · demo</p><NavLink to={`${base}/settings`} className="mt-3 inline-flex items-center gap-2 text-xs text-slate-300 hover:text-white"><UserRoundCog size={15}/>Profile settings</NavLink></div>}
      <button onClick={signOut} title={isDemo ? 'Exit demo preview' : 'Sign out'} className={`flex items-center justify-center gap-3 rounded-xl p-3 md:justify-start ${isAdmin ? 'text-slate-300 hover:bg-white/10 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}><LogOut size={18} /><span className="hidden text-sm md:inline">{isDemo ? 'Exit preview' : 'Sign out'}</span></button>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 shadow-sm shadow-slate-200/30 backdrop-blur-xl sm:px-7"><div><p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-indigo-600">FinAssist AI <span className="mx-1 text-slate-300">/</span> {config.title}</p><p className="mt-0.5 text-sm font-semibold text-slate-800">{currentPage}</p></div><div className="flex items-center gap-3 sm:gap-5"><div className="hidden text-right sm:block"><p className="text-xs font-semibold text-slate-800">{displayName}</p>{isDemo && <p className="text-[10px] text-slate-500">{isAdmin ? 'Chief Administrator · demo' : 'Preview account'}</p>}</div><span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-bold text-white ring-4 ring-indigo-50">{displayName.trim().split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'U'}</span><button onClick={() => navigate('/')} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-700"><ArrowLeft size={14} />All portals</button></div></header>
      {isDemo && <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs leading-5 text-amber-900 sm:px-6"><ShieldAlert size={15} className="mr-1.5 inline-block align-[-3px]" /><strong>DEMO PREVIEW:</strong> no credentials or permissions are verified. This role selection is only for displaying sample UI; backend authorization is not connected.</div>}
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><Outlet /></main>
    </div>
  </div>
}

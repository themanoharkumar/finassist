import { Bell, Menu, Search } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'

const titles = { '/': 'Dashboard', '/assistant': 'AI Assistant', '/reports': 'Financial Reports', '/analytics': 'Analytics', '/settings': 'Settings' }

export default function Navbar({ onMenuClick = () => {} }) {
  const { pathname } = useLocation()
  const { user } = useAuth()
  return <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur sm:px-8">
    <div className="flex items-center gap-3"><button onClick={onMenuClick} aria-label="Open navigation" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20} /></button><div><h1 className="text-lg font-semibold text-slate-900">{titles[pathname] || 'Workspace'}</h1><p className="hidden text-xs text-slate-500 sm:block">Here’s your company’s financial overview</p></div></div>
    <div className="flex items-center gap-2 sm:gap-4"><button aria-label="Search" className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100"><Search size={19} /></button><button aria-label="Notifications" className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100"><Bell size={19} /><span className="absolute right-2 top-2 size-2 rounded-full bg-rose-500" /></button><div className="flex items-center gap-2 border-l border-slate-200 pl-3 sm:pl-4"><span className="grid size-9 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">{user?.name?.split(' ').map((part) => part[0]).join('') || 'U'}</span><span className="hidden text-sm font-medium text-slate-700 md:block">{user?.name || 'Guest'}</span></div></div>
  </header>
}

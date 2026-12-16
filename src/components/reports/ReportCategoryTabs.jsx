import { FileStack } from 'lucide-react'

export default function ReportCategoryTabs({ categories, activeCategory, counts, onChange }) {
  return <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Report categories">
    <CategoryButton label="All reports" count={counts.All || 0} active={activeCategory === 'All'} onClick={() => onChange('All')} />
    {categories.map((category) => <CategoryButton key={category} label={category} count={counts[category] || 0} active={activeCategory === category} onClick={() => onChange(category)} />)}
  </nav>
}

function CategoryButton({ label, count, active, onClick }) {
  return <button onClick={onClick} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${active ? 'bg-indigo-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'}`}><FileStack size={14} />{label}<span className={`rounded-md px-1.5 py-0.5 text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{count}</span></button>
}

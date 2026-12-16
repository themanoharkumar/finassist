import { Info } from 'lucide-react'

export default function EmployeeDemoBadge({ children = 'Sample employee data for frontend demonstration' }) {
  return <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-800"><Info size={14} className="shrink-0" /><span>{children}</span></div>
}

import { Info } from 'lucide-react'

export default function ManagerDemoBanner({ children = 'Fictional demo data for frontend review. No payroll or company records are connected.' }) {
  return <div className="manager-demo-banner flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-3 text-[11px] leading-5 text-amber-900"><Info size={15} className="mt-0.5 shrink-0" />{children}</div>
}

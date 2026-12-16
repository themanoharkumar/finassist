import { BadgeIndianRupee, ClipboardList, FileText, ReceiptIndianRupee, WalletCards } from 'lucide-react'
import { formatDate } from '../../utils/employeeFinance.js'

const icons = { salary: WalletCards, payslip: ReceiptIndianRupee, task: ClipboardList, expense: BadgeIndianRupee, document: FileText }
export default function EmployeeRecentActivity({ activities }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold text-slate-900">Recent Activity</h2><p className="mt-1 text-sm text-slate-500">Latest employee portal updates · demo data</p><div className="mt-5 space-y-4">{activities.map((activity) => { const Icon = icons[activity.type] || FileText; return <div key={activity.id} className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600"><Icon size={16} /></span><div className="min-w-0 flex-1"><p className="text-sm font-medium text-slate-800">{activity.title}</p><p className="mt-0.5 text-xs leading-5 text-slate-500">{activity.detail}</p></div><time className="shrink-0 text-[10px] text-slate-400">{formatDate(activity.date, { day: 'numeric', month: 'short' })}</time></div> })}</div></section>
}

import { AlertCircle, CheckCircle2, Clock3, LoaderCircle } from 'lucide-react'

const statusStyles = {
  Uploaded: { className: 'bg-slate-100 text-slate-600', Icon: Clock3 },
  Processing: { className: 'bg-amber-50 text-amber-700', Icon: LoaderCircle },
  Processed: { className: 'bg-emerald-50 text-emerald-700', Icon: CheckCircle2 },
  Failed: { className: 'bg-rose-50 text-rose-700', Icon: AlertCircle },
}

export default function ReportStatusBadge({ status }) {
  const { className, Icon } = statusStyles[status] || statusStyles.Uploaded
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}><Icon size={13} className={status === 'Processing' ? 'animate-spin' : ''} />{status || 'Uploaded'}</span>
}

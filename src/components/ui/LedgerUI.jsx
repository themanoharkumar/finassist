import { useEffect, useRef } from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'

export const inr = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0))

export const inrShort = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

export const fmtDate = (value) => {
  if (!value) return '—'
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? `${value}T12:00:00` : value
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(value)
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}

export function PageHeader({ title, description, actions }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-rule)] pb-5">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-[var(--color-muted)]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

export function StatLedger({ items }) {
  return (
    <section
      aria-label="Key figures"
      className="coral-sheet grid divide-y divide-[var(--color-rule)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4"
    >
      {items.map((item, idx) => (
        <div
          key={item.label}
          className={`px-5 py-4 ${idx > 0 ? 'lg:border-l lg:border-[var(--color-rule)]' : ''} ${idx === 1 || idx === 3 ? 'sm:border-l sm:border-[var(--color-rule)]' : ''} ${idx >= 2 ? 'sm:border-t sm:border-[var(--color-rule)] lg:border-t-0' : ''}`}
        >
          <p className="text-xs font-medium text-[var(--color-muted)]">{item.label}</p>
          <p className="fig mt-1.5 text-xl font-medium text-[var(--color-ink)]">{item.value}</p>
          {item.note && <p className="mt-1 text-xs text-[var(--color-subtle)]">{item.note}</p>}
        </div>
      ))}
    </section>
  )
}

export function StatusStamp({ status }) {
  const norm = String(status || '').trim().toLowerCase()
  let cls = 'coral-stamp'
  if (['paid', 'approved', 'resolved', 'completed', 'stored'].includes(norm)) cls = 'coral-stamp coral-stamp-settled'
  else if (['active', 'present', 'ongoing'].includes(norm)) cls = 'coral-stamp coral-stamp-ok'
  else if (['pending', 'in_progress', 'in_review', 'planning', 'upcoming', 'late', 'half_day', 'on_hold', 'open'].includes(norm)) cls = 'coral-stamp coral-stamp-warn'
  else if (['rejected', 'cancelled', 'inactive', 'resigned', 'absent', 'delayed', 'urgent'].includes(norm)) cls = 'coral-stamp coral-stamp-danger'
  const label = norm ? norm.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase()) : 'Unknown'
  return <span className={cls}>{label}</span>
}

export function LoadingRows({ rows = 4 }) {
  return (
    <div className="space-y-3 p-5" role="status" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="coral-skeleton h-9 w-full" />
      ))}
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="px-6 py-12 text-center">
      <h3 className="text-base font-semibold text-[var(--color-ink)]">{title}</h3>
      {description && <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--color-muted)]">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

export function ErrorNotice({ message, onRetry }) {
  if (!message) return null
  return (
    <div role="alert" className="coral-alert coral-alert-error">
      <AlertCircle size={17} className="mt-0.5 shrink-0" />
      <p className="flex-1">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-medium underline underline-offset-2">
          Retry
        </button>
      )}
    </div>
  )
}

export function SuccessNotice({ message, onDismiss }) {
  if (!message) return null
  return (
    <div role="status" className="coral-alert coral-alert-ok">
      <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
      <p className="flex-1">{message}</p>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss notice" className="rounded p-0.5 hover:bg-black/5">
          <X size={15} />
        </button>
      )}
    </div>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block text-sm font-medium text-[var(--color-ink-2)]">
      <span>{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-xs font-normal text-[var(--color-muted)]">{hint}</span>}
    </label>
  )
}

export function CoralDialog({ open, title, description, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) {
      el.showModal()
    } else if (!open && el.open) {
      el.close()
    }
  }, [open])

  if (!open) return null

  return (
    <dialog
      ref={ref}
      className="coral-dialog"
      onCancel={(e) => {
        e.preventDefault()
        onClose?.()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose?.()
      }}
      aria-labelledby="coral-dialog-title"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--color-rule)] px-5 py-4">
        <div className="min-w-0">
          <h2 id="coral-dialog-title" className="text-lg font-semibold text-[var(--color-ink)]">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-[var(--color-muted)]">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="coral-btn coral-btn-ghost min-h-8 px-2"
        >
          <X size={18} />
        </button>
      </div>
      <div className="max-h-[calc(100vh-11rem)] overflow-y-auto px-5 py-5">{children}</div>
    </dialog>
  )
}

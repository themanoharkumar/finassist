import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AlertCircle, LoaderCircle, RefreshCw, Search } from 'lucide-react'
import api from '../../services/api.js'
import { getAdminDashboard } from '../../services/adminService.js'
import { getManagerDashboard } from '../../services/managerDashboardService.js'
import { getEmployeeDashboard } from '../../services/employeeDashboardService.js'
import { formatApiError } from '../../utils/apiError.js'

const dashboardLoaders = {
  administrator: (signal) => api.get('/admin/dashboard', { signal }),
  manager: (signal) => api.get('/manager/dashboard', { signal }),
  employee: (signal) => api.get('/employee/dashboard', { signal }),
}

const endpointFor = (role, page) => {
  if (page === 'dashboard') return dashboardLoaders[role]
  if (page === 'employees' && role !== 'employee') return (signal) => api.get('/employees/', { signal })
  if (page === 'departments' && role === 'administrator') return (signal) => api.get('/departments/', { signal })
  if ((page === 'payroll' && role === 'manager') || (['payslips', 'payments'].includes(page) && role === 'employee')) {
    return (signal) => api.get('/payroll/', { signal })
  }
  if ((page === 'finance' && role === 'administrator') || (page === 'expenses' && role !== 'employee')) {
    return (signal) => api.get('/expenses/', { signal })
  }
  return null
}

function unwrap(result) {
  if (result && typeof result === 'object' && 'status' in result && 'headers' in result && 'data' in result) {
    return result.data
  }
  return result
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

export default function PortalApiPage({ role, page }) {
  const { pathname } = useLocation()
  const load = useMemo(() => endpointFor(role, page), [role, page])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(load))
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const title = page.charAt(0).toUpperCase() + page.slice(1).replaceAll('-', ' ')

  useEffect(() => {
    setQuery('')
  }, [pathname])

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    if (!load) {
      setLoading(false)
      setData(null)
      setError('')
      return () => { active = false; controller.abort() }
    }
    setLoading(true)
    setError('')
    Promise.resolve()
      .then(() => load(controller.signal))
      .then((result) => {
        if (active) setData(unwrap(result))
      })
      .catch((requestError) => {
        if (requestError?.name === 'CanceledError' || requestError?.code === 'ERR_CANCELED') return
        if (active) {
          setError(formatApiError(requestError, 'The data request failed.'))
          setData(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false; controller.abort() }
  }, [load, pathname, reloadKey])

  const rows = Array.isArray(data) ? data.filter(isPlainObject) : null
  const columns = useMemo(() => {
    if (!rows?.length) return []
    const keys = new Set()
    rows.forEach((row) => Object.keys(row).forEach((key) => keys.add(key)))
    return Array.from(keys)
  }, [rows])

  const visibleRows = useMemo(() => {
    if (!rows || !query.trim()) return rows || []
    const needle = query.toLowerCase()
    return rows.filter((row) =>
      columns.some((column) => displayValue(row[column]).toLowerCase().includes(needle)),
    )
  }, [rows, columns, query])

  const summaryEntries = isPlainObject(data) ? Object.entries(data) : null

  return <section className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-indigo-600">Authenticated {role} workspace</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">Data is loaded from the authenticated backend request.</p></div>{load && <button type="button" onClick={() => setReloadKey((key) => key + 1)} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"><RefreshCw size={15} className={loading ? 'animate-spin' : ''}/>Refresh</button>}</header>
    {!load && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950"><b>This module’s API is not available yet.</b> This authenticated route is protected, but the backend currently has no matching endpoint wired for this page. Open the demo preview to see sample UI.</div>}
    {loading && <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600" role="status"><LoaderCircle size={17} className="animate-spin"/>Loading {title.toLowerCase()} from the backend…</div>}
    {error && !loading && <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900" role="alert"><AlertCircle size={18} className="mt-0.5 shrink-0"/><div className="flex-1"><p className="font-semibold">Could not load {title.toLowerCase()}</p><p className="mt-1">{error}</p></div><button type="button" onClick={() => setReloadKey((key) => key + 1)} className="font-semibold underline">Retry</button></div>}
    {!loading && !error && summaryEntries && <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-900">Live summary</h2><dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{summaryEntries.map(([key, value]) => <div key={key} className="rounded-xl bg-slate-50 p-4"><dt className="text-xs font-medium capitalize text-slate-500">{key.replaceAll('_', ' ')}</dt><dd className="mt-1 break-words text-lg font-semibold text-slate-900">{displayValue(value)}</dd></div>)}</dl></section>}
    {!loading && !error && rows && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><p className="text-sm text-slate-600">{rows.length} record{rows.length === 1 ? '' : 's'} returned by the API</p><label className="relative block w-full sm:w-72"><span className="sr-only">Search loaded records</span><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search loaded records" className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"/></label></div>{visibleRows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{columns.map((column) => <th key={column} className="px-4 py-3 font-semibold">{column.replaceAll('_', ' ')}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{visibleRows.map((row, index) => <tr key={row.id || index} className="align-top text-slate-700">{columns.map((column) => <td key={column} className="max-w-sm px-4 py-3">{displayValue(row[column])}</td>)}</tr>)}</tbody></table></div> : <p className="p-8 text-center text-sm text-slate-500">{rows.length ? 'No records match your search.' : 'No records are available yet.'}</p>}</section>}
  </section>
}

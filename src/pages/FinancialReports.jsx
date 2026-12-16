import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Clock3, FileStack, FileUp } from 'lucide-react'
import ConfirmDeleteDialog from '../components/reports/ConfirmDeleteDialog.jsx'
import DocumentDetailsPanel from '../components/reports/DocumentDetailsPanel.jsx'
import DocumentPreviewModal from '../components/reports/DocumentPreviewModal.jsx'
import FileUpload from '../components/reports/FileUpload.jsx'
import ReportCategoryTabs from '../components/reports/ReportCategoryTabs.jsx'
import ReportFilters from '../components/reports/ReportFilters.jsx'
import ReportList from '../components/reports/ReportList.jsx'

const categories = ['Annual Reports', 'Balance Sheets', 'Income Statements', 'Cash Flow Statements']

const initialReports = [
  { id: 'report-annual-2025', name: 'Annual Report FY 2025.pdf', size: '4.8 MB', uploadedAt: 'Dec 10, 2026', category: 'Annual Reports', status: 'Processed', mock: true },
  { id: 'report-balance-q3', name: 'Balance Sheet Q3 2026.pdf', size: '2.1 MB', uploadedAt: 'Dec 09, 2026', category: 'Balance Sheets', status: 'Processing', mock: true },
  { id: 'report-income-q3', name: 'Income Statement Q3 2026.pdf', size: '1.6 MB', uploadedAt: 'Dec 08, 2026', category: 'Income Statements', status: 'Processed', mock: true },
  { id: 'report-cashflow-q3', name: 'Cash Flow Statement Q3 2026.pdf', size: '1.9 MB', uploadedAt: 'Dec 06, 2026', category: 'Cash Flow Statements', status: 'Uploaded', mock: true },
  { id: 'report-annual-2024', name: 'Annual Report FY 2024.pdf', size: '5.2 MB', uploadedAt: 'Dec 02, 2026', category: 'Annual Reports', status: 'Failed', mock: true },
]

const formatFileSize = (bytes) => bytes >= 1024 * 1024
  ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  : `${Math.max(1, Math.round(bytes / 1024))} KB`

const getCategory = (name) => {
  const lowerName = name.toLowerCase()
  if (lowerName.includes('balance')) return 'Balance Sheets'
  if (lowerName.includes('income') || lowerName.includes('profit')) return 'Income Statements'
  if (lowerName.includes('cash')) return 'Cash Flow Statements'
  return 'Annual Reports'
}

export default function FinancialReports() {
  const [reports, setReports] = useState(initialReports)
  const [selectedId, setSelectedId] = useState(initialReports[0].id)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [status, setStatus] = useState('All')
  const [previewDocument, setPreviewDocument] = useState(null)
  const [deleteDocument, setDeleteDocument] = useState(null)
  const objectUrlsRef = useRef(new Set())

  useEffect(() => () => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    objectUrlsRef.current.clear()
  }, [])

  const addFiles = (files) => {
    const newReports = files.map((file) => {
      const fileUrl = URL.createObjectURL(file)
      objectUrlsRef.current.add(fileUrl)
      return {
        id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
        name: file.name,
        size: formatFileSize(file.size),
        uploadedAt: new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date()),
        category: getCategory(file.name),
        status: 'Uploaded',
        fileUrl,
        mock: false,
      }
    })
    setReports((current) => [...newReports, ...current])
    setSelectedId(newReports[0]?.id)
    setCategory('All')
    setSearch('')
    setStatus('All')
  }

  const filteredReports = useMemo(() => reports.filter((report) => {
    const matchesText = `${report.name} ${report.category}`.toLowerCase().includes(search.trim().toLowerCase())
    return matchesText && (category === 'All' || report.category === category) && (status === 'All' || report.status === status)
  }), [reports, search, category, status])

  const counts = useMemo(() => reports.reduce((result, report) => {
    result.All += 1
    result[report.category] = (result[report.category] || 0) + 1
    return result
  }, { All: 0 }), [reports])

  const selectedDocument = filteredReports.find((report) => report.id === selectedId) || filteredReports[0] || null
  const processedCount = reports.filter((report) => report.status === 'Processed').length
  const processingCount = reports.filter((report) => report.status === 'Processing').length
  const failedCount = reports.filter((report) => report.status === 'Failed').length

  const confirmDelete = () => {
    if (!deleteDocument) return
    if (deleteDocument.fileUrl) {
      URL.revokeObjectURL(deleteDocument.fileUrl)
      objectUrlsRef.current.delete(deleteDocument.fileUrl)
    }
    const remaining = reports.filter((report) => report.id !== deleteDocument.id)
    setReports(remaining)
    if (previewDocument?.id === deleteDocument.id) setPreviewDocument(null)
    setSelectedId(remaining[0]?.id || null)
    setDeleteDocument(null)
  }

  return <div className="mx-auto w-full max-w-[1500px] space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold uppercase tracking-[0.14em] text-indigo-600">DOCUMENT WORKSPACE</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Financial Reports</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">Organise, preview, and prepare company reports for financial analysis.</p></div><div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500"><FileStack size={15} className="mr-1.5 inline text-indigo-500" />{reports.length} documents</div></header>

    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[
      { label: 'Total reports', value: reports.length, icon: FileStack, color: 'bg-indigo-50 text-indigo-600' },
      { label: 'Processed', value: processedCount, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
      { label: 'Processing', value: processingCount, icon: Clock3, color: 'bg-amber-50 text-amber-600' },
      { label: 'Needs attention', value: failedCount, icon: AlertCircle, color: 'bg-rose-50 text-rose-600' },
    ].map(({ label, value, icon: Icon, color }) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"><div className="flex items-center justify-between gap-2"><p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p><span className={`grid size-9 place-items-center rounded-xl ${color}`}><Icon size={18} /></span></div><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></article>)}</div>

    <FileUpload onFilesSelected={addFiles} />

    <div className="space-y-3"><div><h2 className="text-sm font-semibold text-slate-800">Browse by category</h2><p className="mt-1 text-xs text-slate-400">Choose a report type to narrow your library.</p></div><ReportCategoryTabs categories={categories} activeCategory={category} counts={counts} onChange={setCategory} /></div>

    <ReportFilters search={search} onSearchChange={setSearch} category={category} onCategoryChange={setCategory} status={status} onStatusChange={setStatus} categories={categories} />

    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.8fr)]"><ReportList items={filteredReports} selectedId={selectedDocument?.id} onSelect={(id) => setSelectedId(id)} onPreview={setPreviewDocument} onDelete={setDeleteDocument} /><DocumentDetailsPanel document={selectedDocument} onPreview={setPreviewDocument} onDelete={setDeleteDocument} /></div>

    {reports.length === 0 && <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs leading-5 text-indigo-800"><FileUp size={16} className="shrink-0" />Your reports are stored in this browser session for this UI demo. A future FastAPI service can persist documents and manage RAG processing.</div>}
    <DocumentPreviewModal document={previewDocument} onClose={() => setPreviewDocument(null)} />
    <ConfirmDeleteDialog document={deleteDocument} onCancel={() => setDeleteDocument(null)} onConfirm={confirmDelete} />
  </div>
}

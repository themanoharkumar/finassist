import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Download, FileText, LoaderCircle, UploadCloud } from 'lucide-react'
import ManagerDemoBanner from '../../components/manager/ManagerDemoBanner.jsx'
import { managerCompanyDocumentsDemo, managerEmployeesDemo, managerFinancialYearsDemo } from '../../data/managerDemoData.js'
import { uploadManagerDocument } from '../../services/managerDocumentService.js'
import { formatApiError } from '../../utils/apiError.js'
import { downloadManagerPdf } from '../../utils/managerPdf.js'

const panel = 'rounded-2xl border border-white/80 bg-white/65 p-5 shadow-lg shadow-slate-900/5 backdrop-blur-xl'
const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0)

function PdfUploadCard({ scope, employeeId, isDemo, onComplete }) {
  const [file, setFile] = useState(null)
  const [progress, setProgress] = useState(0)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [indexed, setIndexed] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setMessage('')
    setIndexed(false)
    if (!file) return setMessage('Choose a PDF report first.')
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return setMessage('Only PDF files are accepted.')
    if (file.size > 20 * 1024 * 1024) return setMessage('File exceeds the 20 MB upload limit.')
    if (isDemo) {
      setMessage('Demo mode is isolated: no PDF was sent to the backend or indexed.')
      return
    }

    setBusy(true)
    setProgress(0)
    try {
      const result = await uploadManagerDocument(file, { scope, ...(scope === 'employee' ? { employee_id: employeeId } : {}) }, (eventProgress) => {
        if (eventProgress.total) setProgress(Math.round((eventProgress.loaded / eventProgress.total) * 100))
      })
      const isIndexed = result?.indexed === true || ['indexed', 'processed'].includes(String(result?.status || '').toLowerCase())
      setIndexed(isIndexed)
      setMessage(isIndexed
        ? 'The backend confirmed the document was indexed. It is ready for authorized retrieval.'
        : 'The backend accepted the request, but did not confirm RAG indexing. Check processing status before using it in chat.')
      onComplete?.(result)
    } catch (error) {
      setMessage(formatApiError(error, 'Upload failed. Check backend availability and permissions.'))
    } finally {
      setBusy(false)
    }
  }

  return <div className="mt-5 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/55 p-4 sm:p-5">
    <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 text-white"><UploadCloud size={19}/></span><div><h3 className="font-semibold">Upload report to AI Assistant with RAG</h3><p className="mt-1 text-xs leading-5 text-slate-600">The backend must validate access, process the PDF, and confirm indexing before the chatbot can retrieve it.</p></div></div>
    <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
      <input aria-label="Choose a financial PDF" type="file" accept="application/pdf,.pdf" onChange={(event) => { setFile(event.target.files?.[0] || null); setMessage(''); setIndexed(false) }} className="min-w-0 flex-1 rounded-xl border border-white bg-white p-2 text-xs"/>
      <button disabled={busy} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy ? <><LoaderCircle size={16} className="animate-spin"/>Uploading {progress}%</> : <><UploadCloud size={16}/>Upload to AI Assistant</>}</button>
    </form>
    {file && <p className="mt-2 text-xs text-slate-500">{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</p>}
    {busy && <div className="mt-3 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }}/></div>}
    {message && <div role="status" className={`mt-3 rounded-xl p-3 text-xs leading-5 ${indexed ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>{indexed && <CheckCircle2 size={14} className="mr-1 inline"/>}{message}{indexed && <Link to="/demo/manager/assistant" className="ml-2 inline-flex items-center gap-1 font-semibold underline">Open AI Assistant <ArrowRight size={13}/></Link>}</div>}
    <p className="mt-3 text-[10px] leading-4 text-slate-500">No document identity or role is trusted from this form. FastAPI must authorize the manager and enforce the selected scope using the authenticated JWT.</p>
  </div>
}

export default function ManagerDocuments() {
  const isDemo = useLocation().pathname.startsWith('/demo/')
  const [query, setQuery] = useState('')
  const [year, setYear] = useState(managerFinancialYearsDemo[0])
  const [employee, setEmployee] = useState(managerEmployeesDemo[0].id)
  const [companyUploadResult, setCompanyUploadResult] = useState(null)
  const [employeeUploadResult, setEmployeeUploadResult] = useState(null)
  const companyReports = useMemo(() => managerCompanyDocumentsDemo.filter((document) => `${document.name} ${document.category} ${document.period}`.toLowerCase().includes(query.toLowerCase())), [query])
  const employeeRecord = managerEmployeesDemo.find((record) => record.id === employee) || managerEmployeesDemo[0]

  const downloadCompany = () => downloadManagerPdf(`Company financial report · ${year}`,
    [`Scope: Company demonstration`, `Financial year: ${year}`, ...managerCompanyDocumentsDemo.map((document) => `${document.name} · ${document.category} · ${document.period} · Sample only`), 'All financial data in this downloadable sample is fictional.'],
    `company-financial-report-${year.replaceAll(' ', '-')}.pdf`)
  const downloadEmployee = () => downloadManagerPdf(`Employee financial report · ${employeeRecord.name}`,
    [`Employee: ${employeeRecord.name} (${employeeRecord.id})`, `Department: ${employeeRecord.department}`, `Designation: ${employeeRecord.designation}`, `Financial year: ${year}`, `Annual salary paid (sample): ${money(employeeRecord.annualPaid)}`, `Annual incentives (sample): ${money(employeeRecord.incentivePaid)}`, `Deductions (sample): ${money(employeeRecord.deductionsPaid)}`, 'This is fictional demonstration data.'],
    `${employeeRecord.id}-financial-report.pdf`)

  return <div className="space-y-5">
    <header><p className="text-xs font-bold uppercase tracking-widest text-indigo-700">Records &amp; knowledge base</p><h1 className="mt-1 text-2xl font-bold">Financial Documents</h1><p className="mt-1 text-sm text-slate-500">Download reports or submit them to the authorized AI knowledge base.</p></header>
    <ManagerDemoBanner>Report listings and downloadable report contents use fictional sample data. RAG availability depends on FastAPI processing confirmation.</ManagerDemoBanner>

    <section className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-indigo-700">01 · Company scope</p><h2 className="mt-1 text-lg font-semibold">Company Financial Report</h2><p className="mt-1 text-xs text-slate-500">Annual reports, revenue, expenses, budget and profit-and-loss samples.</p></div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search company reports" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"/></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{companyReports.map((document) => <article key={document.id} className="rounded-xl bg-slate-50 p-4"><FileText size={18} className="text-indigo-600"/><h3 className="mt-3 text-sm font-semibold">{document.name}</h3><p className="mt-1 text-xs text-slate-500">{document.category} · {document.period}</p><p className="mt-1 text-[10px] text-slate-400">Uploaded {document.uploadedAt} by {document.uploadedBy} · {document.status}</p></article>)}{companyReports.length === 0 && <p className="text-sm text-slate-500">No company reports match that search.</p>}</div>
      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-100 bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="text-sm font-semibold">Download Company Financial Report</h3><p className="mt-1 text-xs text-slate-500">Creates a formatted PDF summary from the selected demo year.</p></div><div className="flex flex-wrap gap-2"><select aria-label="Company report financial year" value={year} onChange={(event) => setYear(event.target.value)} className="rounded-xl border bg-white px-3 py-2 text-sm">{managerFinancialYearsDemo.map((item) => <option key={item}>{item}</option>)}</select><button onClick={downloadCompany} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"><Download size={16}/>Download report</button></div></div>
      <PdfUploadCard key="company-upload" scope="company" isDemo={isDemo} onComplete={setCompanyUploadResult}/>
      {companyUploadResult && <p className="mt-2 text-[10px] text-slate-500">Latest company upload response: {companyUploadResult.status || 'accepted without a status'}</p>}
    </section>

    <section className={panel}>
      <div><p className="text-xs font-bold uppercase tracking-wider text-indigo-700">02 · Employee scope</p><h2 className="mt-1 text-lg font-semibold">Employee Financial Report</h2><p className="mt-1 text-xs text-slate-500">Select an employee to preview and download a sample personal financial summary.</p></div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,.8fr)]"><div className="rounded-xl bg-slate-50 p-4"><label className="block text-xs font-semibold text-slate-600">Employee<select value={employee} onChange={(event) => { setEmployee(event.target.value); setEmployeeUploadResult(null) }} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">{managerEmployeesDemo.map((record) => <option key={record.id} value={record.id}>{record.name} · {record.id}</option>)}</select></label><div className="mt-4 grid gap-2 sm:grid-cols-2"><div className="rounded-lg bg-white p-3"><p className="text-[10px] text-slate-500">Annual salary paid · sample</p><p className="mt-1 text-sm font-bold">{money(employeeRecord.annualPaid)}</p></div><div className="rounded-lg bg-white p-3"><p className="text-[10px] text-slate-500">Annual incentives · sample</p><p className="mt-1 text-sm font-bold">{money(employeeRecord.incentivePaid)}</p></div><div className="rounded-lg bg-white p-3"><p className="text-[10px] text-slate-500">Deductions · sample</p><p className="mt-1 text-sm font-bold">{money(employeeRecord.deductionsPaid)}</p></div><div className="rounded-lg bg-white p-3"><p className="text-[10px] text-slate-500">Department</p><p className="mt-1 text-sm font-bold">{employeeRecord.department}</p></div></div></div><div className="flex flex-col justify-between rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-sky-50/80 p-4"><div><h3 className="text-sm font-semibold">Download Employee Financial Report</h3><p className="mt-1 text-xs leading-5 text-slate-500">Includes the selected employee’s sample salary, incentive and deduction summary for {year}.</p></div><button onClick={downloadEmployee} className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white"><Download size={16}/>Download employee report</button></div></div>
      <PdfUploadCard key={`employee-upload-${employee}`} scope="employee" employeeId={employee} isDemo={isDemo} onComplete={setEmployeeUploadResult}/>
      {employeeUploadResult && <p className="mt-2 text-[10px] text-slate-500">Latest employee upload response: {employeeUploadResult.status || 'accepted without a status'}</p>}
    </section>
  </div>
}

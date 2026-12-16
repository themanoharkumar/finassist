import { useCallback, useEffect, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import api from '../../services/api.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatApiError, formatBlobApiError } from '../../utils/apiError.js'
import {
  EmptyState,
  ErrorNotice,
  Field,
  LoadingRows,
  PageHeader,
  StatusStamp,
  SuccessNotice,
  fmtDate,
} from '../../components/ui/LedgerUI.jsx'

export default function LiveDocuments({ role }) {
  const { user } = useAuth()
  const canSetScope = role === 'administrator' || role === 'manager'
  const [rows, setRows] = useState([])
  const [file, setFile] = useState(null)
  const [category, setCategory] = useState('financial_report')
  const [scope, setScope] = useState(canSetScope ? 'company' : 'employee')
  const [period, setPeriod] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/documents/')
      setRows(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load documents.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const upload = async (e) => {
    e.preventDefault()
    if (!file) return setError('Select a PDF file first.')
    const form = new FormData()
    form.append('file', file)
    form.append('category', category)
    form.append('scope', scope)
    if (period.trim()) form.append('period', period.trim())
    setUploading(true)
    setError('')
    try {
      await api.post('/documents/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      })
      setFile(null)
      setPeriod('')
      e.currentTarget.reset()
      setNotice('PDF validated and stored on server.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'PDF upload failed.'))
    } finally {
      setUploading(false)
    }
  }

  const download = async (doc) => {
    setError('')
    try {
      const res = await api.get(`/documents/${doc.id}/download`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = doc.name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setError(await formatBlobApiError(err, 'Could not download document.'))
    }
  }

  const remove = async (doc) => {
    if (!window.confirm(`Delete "${doc.name}"?`)) return
    setError('')
    try {
      await api.delete(`/documents/${doc.id}`)
      setNotice('Document deleted.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not delete document.'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents"
        description="Upload validated PDFs (maximum 10 MB) and download authorized files."
      />
      <ErrorNotice message={error} onRetry={load} />
      <SuccessNotice message={notice} onDismiss={() => setNotice('')} />

      <form onSubmit={upload} className="coral-sheet grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto] lg:items-end">
        <Field label="PDF file">
          <input type="file" accept="application/pdf,.pdf" required onChange={(e) => setFile(e.target.files?.[0] || null)} className="coral-input py-1.5 text-xs" />
        </Field>
        <Field label="Category">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="coral-select">
            <option value="financial_report">Financial report</option>
            <option value="payslip">Payslip</option>
            <option value="invoice">Invoice / receipt</option>
            <option value="tax">Tax filing</option>
            <option value="policy">Policy</option>
          </select>
        </Field>
        {canSetScope ? (
          <Field label="Scope">
            <select value={scope} onChange={(e) => setScope(e.target.value)} className="coral-select">
              <option value="company">Company</option>
              <option value="employee">Personal</option>
            </select>
          </Field>
        ) : (
          <Field label="Scope">
            <input value="Personal" disabled className="coral-input" />
          </Field>
        )}
        <Field label="Period (optional)">
          <input value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="FY 2026-27" className="coral-input" />
        </Field>
        <button type="submit" disabled={uploading || !file} className="coral-btn coral-btn-primary">
          <Upload size={15} />
          {uploading ? 'Uploading…' : 'Upload PDF'}
        </button>
      </form>

      <section className="coral-sheet overflow-hidden">
        {loading ? (
          <LoadingRows />
        ) : rows.length ? (
          <div className="overflow-x-auto">
            <table className="coral-table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Scope</th>
                  <th>Category</th>
                  <th className="text-right">Size</th>
                  <th>Uploaded</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <p className="font-medium text-[var(--color-ink)]">{d.name}</p>
                      <p className="text-xs text-[var(--color-muted)]">{d.period || 'No period'} by {d.uploader_name || 'Staff'}</p>
                    </td>
                    <td><StatusStamp status={d.scope} /></td>
                    <td>{d.category.replaceAll('_', ' ')}</td>
                    <td className="fig text-right">{(d.file_size / 1024).toFixed(1)} KB</td>
                    <td className="fig whitespace-nowrap">{fmtDate(d.created_at)}</td>
                    <td className="whitespace-nowrap">
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => download(d)} className="coral-btn coral-btn-secondary min-h-8 px-2.5 text-xs">
                          <Download size={13} />
                          Download
                        </button>
                        {(role === 'administrator' || d.uploaded_by === user?.id) && (
                          <button type="button" onClick={() => remove(d)} className="coral-btn coral-btn-danger min-h-8 px-2.5 text-xs">Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No documents uploaded" description="Upload a PDF above to store it safely with role-based access." />
        )}
      </section>
    </div>
  )
}

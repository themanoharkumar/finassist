import { FileUp, FolderOpen, UploadCloud } from 'lucide-react'
import { useRef, useState } from 'react'

const MAX_FILE_SIZE = 20 * 1024 * 1024

export default function FileUpload({ onFilesSelected = () => {} }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  const acceptFiles = (fileList) => {
    const files = Array.from(fileList || [])
    const invalid = files.find((file) => file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf'))
    if (invalid) {
      setError(`${invalid.name} is not a PDF. Please choose PDF financial reports only.`)
      return
    }
    const oversized = files.find((file) => file.size > MAX_FILE_SIZE)
    if (oversized) {
      setError(`${oversized.name} exceeds the 20 MB upload limit.`)
      return
    }
    setError('')
    if (files.length) onFilesSelected(files)
  }

  return <section onDragOver={(event) => { event.preventDefault(); setDragging(true) }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false) }} onDrop={(event) => { event.preventDefault(); setDragging(false); acceptFiles(event.dataTransfer.files) }} className={`rounded-2xl border-2 border-dashed p-5 transition sm:p-6 ${dragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white'}`}>
    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><UploadCloud size={23} /></span>
      <div className="min-w-0 flex-1"><h2 className="font-semibold text-slate-900">Upload financial reports</h2><p className="mt-1 text-sm text-slate-500">Drag and drop PDF files here, or browse from your device.</p><p className="mt-1 text-xs text-slate-400">PDF only · Up to 20 MB per file · Multiple files supported</p></div>
      <button type="button" onClick={() => inputRef.current?.click()} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"><FolderOpen size={17} />Browse files</button>
    </div>
    {error && <p role="alert" className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700"><FileUp size={16} />{error}</p>}
    <input ref={inputRef} type="file" accept="application/pdf,.pdf" multiple className="hidden" onChange={(event) => { acceptFiles(event.target.files); event.target.value = '' }} />
  </section>
}

import { ArrowUp, Paperclip } from 'lucide-react'
import { useRef, useState } from 'react'

export default function ChatInput({ onSend, disabled = false }) {
  const [value, setValue] = useState('')
  const textareaRef = useRef(null)

  const submit = (event) => {
    event.preventDefault()
    const text = value.trim()
    if (!text || disabled) return
    onSend?.(text)
    setValue('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }

  return <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm shadow-slate-200/60 focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-50">
    <div className="flex items-end gap-2">
      <button type="button" disabled aria-label="Attach a financial document (coming soon)" title="Attachments coming soon" className="mb-0.5 cursor-not-allowed rounded-xl p-2.5 text-slate-300"><Paperclip size={18} /></button>
      <textarea ref={textareaRef} aria-label="Message input" rows={1} value={value} disabled={disabled} onChange={(event) => { setValue(event.target.value); event.target.style.height = 'auto'; event.target.style.height = `${Math.min(event.target.scrollHeight, 144)}px` }} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit() } }} placeholder="Ask about revenue, expenses, or company performance…" className="max-h-36 min-h-10 flex-1 resize-none bg-transparent px-2 py-2.5 text-sm leading-5 text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-50" />
      <button type="submit" disabled={!value.trim() || disabled} aria-label="Send message" title="Send message" className="mb-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"><ArrowUp size={19} /></button>
    </div>
    <p className="px-12 pb-1 pt-1 text-[10px] text-slate-400">Enter to send · Shift + Enter for a new line</p>
  </form>
}

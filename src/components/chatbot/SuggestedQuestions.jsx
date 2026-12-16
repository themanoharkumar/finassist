import { ArrowUpRight } from 'lucide-react'

export default function SuggestedQuestions({ questions = [], onSelect = () => {}, disabled = false }) {
  if (!questions.length) return null
  return <div className="mt-7 grid gap-2 sm:grid-cols-2">{questions.map((question) => <button key={question} onClick={() => onSelect(question)} disabled={disabled} className="group flex min-h-14 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"><span>{question}</span><ArrowUpRight size={15} className="shrink-0 text-indigo-400 opacity-0 transition group-hover:opacity-100" /></button>)}</div>
}

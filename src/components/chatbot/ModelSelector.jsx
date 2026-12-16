import { ChevronDown, Sparkles } from 'lucide-react'

const models = [
  { value: 'Google Gemini', label: 'Google Gemini', abbreviation: 'G' },
  { value: 'xAI Grok', label: 'xAI Grok', abbreviation: 'X' },
]

export default function ModelSelector({ value = 'Google Gemini', onChange = () => {}, disabled = false }) {
  const selected = models.find((model) => model.value === value) || models[0]
  return <label className="relative inline-flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm">
    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700">{selected.abbreviation}</span>
    <span className="hidden text-xs text-slate-400 sm:inline">Model</span>
    <select value={selected.value} disabled={disabled} onChange={(event) => onChange(event.target.value)} aria-label="Select AI model" className="max-w-[130px] cursor-pointer appearance-none bg-transparent pr-4 font-semibold text-slate-800 outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:max-w-none">
      {models.map((model) => <option key={model.value} value={model.value}>{model.label}</option>)}
    </select>
    <ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-slate-400" />
    <Sparkles size={14} className="sr-only" />
  </label>
}

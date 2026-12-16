import { ShieldCheck, Sparkles } from 'lucide-react'
import ChatWindow from '../components/chatbot/ChatWindow.jsx'

export default function Chatbot() {
  return <div className="mx-auto w-full max-w-[1500px] space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><div className="flex items-center gap-2 text-sm font-semibold text-indigo-600"><Sparkles size={16} />FINANCIAL INTELLIGENCE</div><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">AI Financial Assistant</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">Ask questions in plain language and explore your company’s financial picture.</p></div>
      <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"><ShieldCheck size={14} />Private workspace</div>
    </div>
    <ChatWindow />
  </div>
}

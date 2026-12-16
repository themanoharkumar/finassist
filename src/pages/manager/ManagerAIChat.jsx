import { Building2, ShieldCheck, Sparkles } from 'lucide-react'
import ChatWindow from '../../components/chatbot/ChatWindow.jsx'

const managerQuestions = [
  "What is our company's total revenue?",
  'What was our net profit in 2025?',
  'Compare revenue and expenses.',
  'What are our major operating expenses?',
  'What is our monthly payroll?',
  'Summarize our annual financial report.',
  'Which department has the highest expenditure?',
  'What is my latest credited salary?',
  'Show pending leave applications.',
  'Summarize company expenses by department.',
]

export default function ManagerAIChat() {
  return <div className="space-y-5"><header><p className="flex items-center gap-2 text-sm font-semibold text-indigo-700"><Building2 size={16} />COMPANY FINANCIAL ASSISTANT</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Company AI assistant</h1><p className="mt-1 text-sm text-slate-500">Explore company reports, payroll summaries, and financial performance.</p></header><div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><ShieldCheck size={16} className="mt-0.5 shrink-0" /><p><strong>Frontend demo only:</strong> no company records are connected. FastAPI must verify the user's JWT and tenant permissions before retrieving company documents.</p></div><ChatWindow scope="manager" title="Company AI assistant" description="Company-level financial questions" questions={managerQuestions} assistantDescription="Mock mode - no company reports, payroll, or financial data is queried." /></div>
}

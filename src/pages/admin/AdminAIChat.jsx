import { ShieldCheck, Sparkles } from 'lucide-react'
import ChatWindow from '../../components/chatbot/ChatWindow.jsx'

const adminQuestions = [
  'What are the total company expenses this month?',
  'How much did we spend on office rent this year?',
  'What is our annual payroll?',
  'Which department has the highest expenses?',
  'How many employees are currently working?',
  'Summarize the annual financial report.',
  'Predict the company financial position next year.',
  'Analyze the performance of our ongoing projects.',
]

export default function AdminAIChat() {
  return <div className="space-y-5"><header><p className="flex items-center gap-2 text-sm font-semibold text-violet-700"><Sparkles size={16} />ORGANIZATION INTELLIGENCE</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">FinAssist AI – Organization Intelligence</h1><p className="mt-1 text-sm text-slate-500">Ask about organization finances, departments, expenses, projects and reports.</p></header><div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><ShieldCheck size={16} className="mt-0.5 shrink-0" /><p><strong>Frontend demo only:</strong> no organization records are connected. FastAPI must authenticate the Administrator and restrict retrieval to the authenticated organization; financial answers and forecasts are not available in mock mode.</p></div><ChatWindow scope="administrator" title="Organization Intelligence" description="Authorized organization questions · choose Gemini or Grok" questions={adminQuestions} assistantDescription="Mock mode — no company records, employee salary records, or external research are queried." /></div>
}

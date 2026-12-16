import { ShieldCheck, Sparkles } from 'lucide-react'
import ChatWindow from '../../components/chatbot/ChatWindow.jsx'
import EmployeeDemoBadge from '../../components/employee/EmployeeDemoBadge.jsx'

const employeeQuestions = [
  'How much salary have I received this year?',
  'What is my total annual incentive?',
  'What was my last credited salary?',
  'Show my November payslip.',
  'What deductions were made this month?',
  'How much money have I spent on company expenses?',
  'Show my monthly salary history.',
  'Summarize my complete financial report.',
]

export default function EmployeeAIChat() {
  return <div className="space-y-5"><header><p className="flex items-center gap-2 text-sm font-semibold text-sky-700"><Sparkles size={16} />PERSONAL FINANCIAL ASSISTANT</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Your personal AI assistant</h1><p className="mt-1 text-sm text-slate-500">Ask about salary, payslips, deductions, authorized expenses and reports.</p></header><EmployeeDemoBadge /><div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><ShieldCheck size={16} className="mt-0.5 shrink-0" /><p><strong>Frontend demo only:</strong> no employee records are connected. Future FastAPI requests must use the employee identity and permissions verified from the JWT.</p></div><ChatWindow scope="employee" title="Personal AI assistant" description="Personal compensation and payslip questions" questions={employeeQuestions} assistantDescription="Mock mode - no employee salary, payslip, or payment data is queried." mockDataNotice="I can't find that answer in connected employee documents. Mock mode has no employee records connected." /></div>
}

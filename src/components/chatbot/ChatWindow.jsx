import { useEffect, useRef, useState } from 'react'
import { Bot, PanelLeftOpen, Sparkles } from 'lucide-react'
import { useChat } from '../../context/ChatContext.jsx'
import ChatHistory from './ChatHistory.jsx'
import ChatInput from './ChatInput.jsx'
import MessageBubble from './MessageBubble.jsx'
import ModelSelector from './ModelSelector.jsx'
import SuggestedQuestions from './SuggestedQuestions.jsx'

const defaultQuestions = [
  "What is the company's total revenue?",
  'What was the net profit last year?',
  'Compare revenue between two financial years.',
  "What are the company's major expenses?",
  "Explain the company's financial performance.",
  "Calculate the company's profit margin.",
]

// Mock only. A future backend request must use the JWT identity for all access checks.
const mockGenerateResponse = ({ message, model }, timerRef, mockDataNotice = 'No financial records or AI provider were queried.') => new Promise((resolve) => {
  timerRef.current = window.setTimeout(() => resolve({
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-assistant`,
    role: 'assistant',
    model,
    mock: true,
    createdAt: new Date().toISOString(),
    content: `Mock response from **${model}**. ${mockDataNotice}\n\nYour question was: "${message}"\n\nConnect the FastAPI service to retrieve and cite records the authenticated user is permitted to access.`,
  }), 850)
})

export default function ChatWindow({
  scope = 'default',
  title = 'Financial assistant',
  description = 'Ask questions about your financial information',
  questions = defaultQuestions,
  assistantDescription = 'Mock response only. No financial records are queried.',
  mockDataNotice,
}) {
  const { model, setModel, conversations, activeConversation, messages, addMessage, startConversation, selectConversation, clearConversation } = useChat(scope)
  const [loading, setLoading] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const endOfMessagesRef = useRef(null)
  const pendingResponseRef = useRef(null)

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, loading])

  useEffect(() => {
    window.clearTimeout(pendingResponseRef.current)
    pendingResponseRef.current = null
    setLoading(false)
    return () => window.clearTimeout(pendingResponseRef.current)
  }, [activeConversation?.id])

  const send = async (content) => {
    const conversationId = activeConversation?.id
    if (!conversationId) return
    const request = { conversation_id: conversationId, message: content, model }
    addMessage(
      { id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-user`, role: 'user', content, model, createdAt: new Date().toISOString() },
      conversationId,
    )
    setLoading(true)
    const response = await mockGenerateResponse(request, pendingResponseRef, mockDataNotice)
    pendingResponseRef.current = null
    addMessage(response, conversationId)
    setLoading(false)
  }

  const cancelPendingResponse = () => {
    window.clearTimeout(pendingResponseRef.current)
    pendingResponseRef.current = null
    setLoading(false)
  }

  const startNewChat = () => {
    cancelPendingResponse()
    startConversation()
    setHistoryOpen(false)
  }

  const clearActiveChat = () => {
    cancelPendingResponse()
    clearConversation()
  }

  return <section className="relative flex h-[min(74vh,780px)] min-h-[520px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/50">
    <div className={`${historyOpen ? 'absolute inset-0 z-20 flex' : 'hidden'} md:relative md:inset-auto md:z-auto md:flex`}>
      <ChatHistory conversations={conversations} activeId={activeConversation?.id} onSelect={selectConversation} onNewChat={startNewChat} onClear={clearActiveChat} onClose={() => setHistoryOpen(false)} />
      {historyOpen && <button className="flex-1 bg-slate-950/30 md:hidden" aria-label="Close chat history" onClick={() => setHistoryOpen(false)} />}
    </div>

    <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex min-h-[72px] items-center justify-between gap-3 border-b border-slate-100 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3"><button onClick={() => setHistoryOpen(true)} aria-label="Open chat history" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"><PanelLeftOpen size={19} /></button><span className="hidden size-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 sm:grid"><Bot size={19} /></span><div className="min-w-0"><h2 className="truncate text-sm font-semibold text-slate-900 sm:text-base">{activeConversation?.title === 'New conversation' ? title : activeConversation?.title}</h2><p className="hidden text-xs text-slate-500 sm:block">{description}</p></div></div>
        <ModelSelector value={model} onChange={setModel} disabled={loading} />
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
        {messages.length === 0 ? <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-center py-4">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200"><Sparkles size={25} /></div>
          <p className="mt-5 text-center text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">FinAssist AI - Mock mode</p>
          <h3 className="mt-2 text-center text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Your financial copilot</h3>
          <p className="mx-auto mt-2 max-w-lg text-center text-sm leading-6 text-slate-500">Choose a role-specific prompt below or write your own question to try the interface.</p>
          <SuggestedQuestions questions={questions} onSelect={send} disabled={loading} />
        </div> : <div className="mx-auto flex max-w-3xl flex-col gap-6">{messages.map((message) => <MessageBubble key={message.id} message={message} />)}{loading && <div className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-xl bg-indigo-600 text-white"><Sparkles size={15} /></span><div className="flex items-center gap-2 rounded-2xl rounded-tl-md bg-slate-100 px-4 py-3"><span className="size-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.2s]" /><span className="size-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.1s]" /><span className="size-1.5 animate-bounce rounded-full bg-indigo-400" /><span className="ml-1 text-xs text-slate-500">{model} is thinking...</span></div></div>}<div ref={endOfMessagesRef} /></div>}
        {messages.length === 0 && <div ref={endOfMessagesRef} />}
      </div>

      <footer className="border-t border-slate-100 bg-white p-3 sm:px-6 sm:py-4"><div className="mx-auto max-w-3xl"><ChatInput onSend={send} disabled={loading} /><p className="mt-2 text-center text-[10px] leading-4 text-slate-400">{assistantDescription} Select Gemini or Grok above. Provider APIs are not called from this frontend.</p></div></footer>
    </div>
  </section>
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { Plus, Send, Trash2 } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import api from '../../services/api.js'
import { formatApiError } from '../../utils/apiError.js'
import { ErrorNotice, PageHeader } from '../../components/ui/LedgerUI.jsx'

const suggestedPrompts = {
  employee: [
    'Summarize my recent payroll and net salary.',
    'What expenses have I submitted this month?',
    'How many attendance entries and pending leaves do I have?',
    'Show my open tasks.',
  ],
  manager: [
    'Give me a full summary of my department payroll and headcount.',
    'What are my recorded expenses this month?',
    'How many pending leave requests need review?',
    'Show open tasks and project budgets.',
  ],
  administrator: [
    'Give me an organization-wide financial and headcount summary.',
    'Break down expenses by category for this year.',
    'Summarize paid and pending payroll.',
    'Show project budgets and pending leave requests.',
  ],
}

export default function LiveAssistant({ role }) {
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef(null)

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/assistant/conversations')
      setConversations(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load conversation history.'))
    }
  }, [])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, loading])

  const openConversation = async (id) => {
    setActiveId(id)
    setError('')
    try {
      const { data } = await api.get(`/assistant/conversations/${encodeURIComponent(id)}`)
      setMessages(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load messages.'))
    }
  }

  const startNew = () => {
    setActiveId(null)
    setMessages([])
    setError('')
  }

  const deleteConv = async (id) => {
    try {
      await api.delete(`/assistant/conversations/${encodeURIComponent(id)}`)
      if (activeId === id) startNew()
      await loadConversations()
    } catch (err) {
      setError(formatApiError(err, 'Could not delete conversation.'))
    }
  }

  const send = async (textOverride) => {
    const text = (textOverride ?? input).trim()
    if (!text || loading) return
    setInput('')
    setError('')
    const tempUser = { id: `tmp-${Date.now()}`, role: 'user', content: text, sources: [] }
    setMessages((prev) => [...prev, tempUser])
    setLoading(true)
    try {
      const { data } = await api.post('/assistant/chat', {
        message: text,
        conversation_id: activeId || undefined,
        model: 'FinAssist Live SQL',
      })
      if (!activeId && data.conversation_id) setActiveId(data.conversation_id)
      setMessages((prev) => [...prev, data])
      await loadConversations()
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempUser.id))
      setInput(text)
      setError(formatApiError(err, 'Assistant request failed.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financial assistant"
        description="Answers strictly from your live PostgreSQL records authorized by your account role."
        actions={
          <button type="button" onClick={startNew} className="coral-btn coral-btn-secondary">
            <Plus size={15} />
            New thread
          </button>
        }
      />

      <ErrorNotice message={error} />

      <div className="coral-sheet grid min-h-[540px] overflow-hidden md:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="border-b border-[var(--color-rule)] bg-[var(--color-paper)] md:border-b-0 md:border-r">
          <div className="border-b border-[var(--color-rule)] px-4 py-3 text-xs font-medium text-[var(--color-muted)]">
            Saved conversations
          </div>
          <div className="max-h-48 divide-y divide-[var(--color-rule)] overflow-y-auto md:max-h-[480px]">
            {conversations.length ? (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 text-sm ${
                    activeId === c.id ? 'bg-[var(--color-cotton)] font-medium text-[var(--color-ink)]' : 'text-[var(--color-muted)] hover:bg-[var(--color-paper-2)]'
                  }`}
                >
                  <button type="button" onClick={() => openConversation(c.id)} className="min-w-0 flex-1 truncate text-left">
                    {c.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteConv(c.id)}
                    aria-label="Delete conversation"
                    className="rounded p-1 text-[var(--color-subtle)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            ) : (
              <p className="px-4 py-6 text-xs text-[var(--color-muted)]">No saved threads yet.</p>
            )}
          </div>
        </aside>

        <div className="flex min-w-0 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="mx-auto max-w-xl py-8">
                <h2 className="text-lg font-semibold text-[var(--color-ink)]">Ask about your live ledger</h2>
                <p className="mt-1 text-sm text-[var(--color-muted)]">
                  Every reply queries PostgreSQL directly inside your JWT permissions and cites the tables used.
                </p>
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {(suggestedPrompts[role] || suggestedPrompts.employee).map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => send(prompt)}
                      className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3.5 py-3 text-left text-sm text-[var(--color-ink-2)] transition-colors hover:border-[var(--color-rule-2)] hover:bg-[var(--color-paper-2)]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <article
                  key={m.id}
                  className={`max-w-2xl ${m.role === 'user' ? 'ml-auto text-right' : ''}`}
                >
                  <div
                    className={`inline-block rounded-lg px-4 py-3 text-left text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[var(--color-board)] text-[var(--color-board-type)]'
                        : 'border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                    }`}
                  >
                    {m.role === 'assistant' ? (
                      <ReactMarkdown
                        disallowedElements={['img']}
                        unwrapDisallowed
                        components={{
                          p: ({ children }) => <p className="my-1.5 first:mt-0 last:mb-0">{children}</p>,
                          ul: ({ children }) => <ul className="my-1.5 list-disc space-y-1 pl-5">{children}</ul>,
                          strong: ({ children }) => <strong className="font-semibold text-[var(--color-ink)]">{children}</strong>,
                        }}
                      >
                        {m.content}
                      </ReactMarkdown>
                    ) : (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    )}
                  </div>
                  {m.role === 'assistant' && m.sources?.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {m.sources.map((s, idx) => (
                        <span key={`${s.table}-${idx}`} className="fig coral-stamp">
                          {s.table} ({s.records})
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))
            )}
            {loading && <p className="text-xs text-[var(--color-muted)]" role="status">Querying database…</p>}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
            className="flex gap-2 border-t border-[var(--color-rule)] bg-[var(--color-paper)] p-3"
          >
            <input
              aria-label="Ask the financial assistant"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder="Ask about payroll, expenses, headcount, leaves, or tasks…"
              className="coral-input flex-1"
            />
            <button type="submit" disabled={loading || !input.trim()} className="coral-btn coral-btn-primary">
              <Send size={15} />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

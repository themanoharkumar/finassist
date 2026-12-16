import { Check, Copy, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import SourceReference from './SourceReference.jsx'

const formatTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export default function MessageBubble({ message }) {
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef(null)
  const isAssistant = message.role === 'assistant'

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return <article className={`flex gap-3 ${isAssistant ? 'justify-start' : 'justify-end'}`}>
    {isAssistant && <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white"><Sparkles size={16} /></span>}
    <div className={`group min-w-0 max-w-[88%] sm:max-w-[78%] ${isAssistant ? '' : 'order-first'}`}>
      <div className={`rounded-2xl px-4 py-3 text-sm leading-6 ${isAssistant ? 'rounded-tl-md bg-slate-100 text-slate-700' : 'rounded-tr-md bg-indigo-600 text-white'}`}>
        {message.mock && <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800"><Sparkles size={11} />Mock response | {message.model}</p>}
        {isAssistant ? <div className="max-w-none"><ReactMarkdown disallowedElements={['img']} unwrapDisallowed components={{
          p: ({ children }) => <p className="my-2 leading-6 first:mt-0 last:mb-0">{children}</p>,
          ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
          li: ({ children }) => <li className="pl-1">{children}</li>,
          strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
          a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="underline">{children}</a>,
          pre: ({ children }) => <pre className="my-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-slate-100">{children}</pre>,
          code: ({ children }) => <code className="rounded bg-slate-200 px-1 py-0.5 font-mono text-xs">{children}</code>,
        }}>{message.content}</ReactMarkdown></div> : <p className="whitespace-pre-wrap">{message.content}</p>}
      </div>
      <div className={`mt-1 flex items-center gap-2 px-1 ${isAssistant ? '' : 'justify-end'}`}>
        {isAssistant && <button onClick={copyMessage} aria-label={copied ? 'Copied response' : 'Copy AI response'} title={copied ? 'Copied' : 'Copy response'} className="rounded-md p-1 text-slate-400 opacity-100 transition hover:bg-slate-100 hover:text-slate-700 sm:opacity-0 sm:group-hover:opacity-100">{copied ? <Check size={14} /> : <Copy size={14} />}</button>}
        <span className="text-[11px] text-slate-400">{message.mock ? 'Demo response' : isAssistant ? 'FinAssist AI' : 'You'}{formatTime(message.createdAt) ? ` · ${formatTime(message.createdAt)}` : ''}</span>
      </div>
      {isAssistant && <SourceReference sources={message.sources} />}
    </div>
    {!isAssistant && <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">You</span>}
  </article>
}

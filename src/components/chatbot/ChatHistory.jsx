import { MessageSquarePlus, PanelLeftClose, Trash2 } from 'lucide-react'

export default function ChatHistory({ conversations = [], activeId, onSelect = () => {}, onNewChat = () => {}, onClear = () => {}, onClose = () => {} }) {
  return <aside className="flex h-full w-full flex-col bg-slate-50 p-4 md:w-64 md:shrink-0 md:border-r md:border-slate-200">
    <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Your conversations</p><button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 md:hidden" aria-label="Close chat history"><PanelLeftClose size={17} /></button></div>
    <button onClick={onNewChat} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"><MessageSquarePlus size={17} />New chat</button>
    <div className="mt-6 flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Recent</p>{conversations.length > 0 && <button onClick={onClear} title="Clear current conversation" aria-label="Clear current conversation" className="rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-600"><Trash2 size={15} /></button>}</div>
    <nav className="mt-2 flex-1 space-y-1 overflow-y-auto" aria-label="Chat history">
      {conversations.length ? conversations.map((conversation) => <button key={conversation.id} onClick={() => { onSelect(conversation.id); onClose() }} className={`w-full truncate rounded-xl px-3 py-2.5 text-left text-sm transition ${conversation.id === activeId ? 'bg-white font-medium text-indigo-700 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:bg-white'}`} title={conversation.title}>{conversation.title}</button>) : <p className="px-3 py-2 text-xs leading-5 text-slate-400">Your saved conversations will appear here.</p>}
    </nav>
    <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-3"><p className="text-xs font-semibold text-indigo-900">Role-scoped demo history</p><p className="mt-1 text-xs leading-5 text-indigo-800/70">This UI state is not an access control. The backend must bind histories and documents to the verified user.</p></div>
  </aside>
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const ChatContext = createContext(null)
const scopes = ['default', 'employee', 'manager', 'administrator']

const createConversation = (model) => ({
  id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
  title: 'New conversation',
  model,
  messages: [],
  updatedAt: Date.now(),
})

const createWorkspace = () => {
  const model = 'Google Gemini'
  const conversation = createConversation(model)
  return { model, conversations: [conversation], activeConversationId: conversation.id }
}

const createInitialWorkspaces = () => Object.fromEntries(scopes.map((scope) => [scope, createWorkspace()]))

export function ChatProvider({ children }) {
  const [workspaces, setWorkspaces] = useState(createInitialWorkspaces)

  useEffect(() => {
    const resetChats = () => setWorkspaces(createInitialWorkspaces())
    window.addEventListener('finassist:session-reset', resetChats)
    return () => window.removeEventListener('finassist:session-reset', resetChats)
  }, [])

  const value = useMemo(() => ({ workspaces, setWorkspaces }), [workspaces])
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

export function useChat(requestedScope = 'default') {
  const context = useContext(ChatContext)
  if (!context) throw new Error('useChat must be used inside ChatProvider')

  const scope = scopes.includes(requestedScope) ? requestedScope : 'default'
  const { setWorkspaces } = context
  const workspace = context.workspaces[scope] || context.workspaces.default
  const activeConversation =
    workspace.conversations.find((conversation) => conversation.id === workspace.activeConversationId) ||
    workspace.conversations[0]

  const startConversation = useCallback(() => {
    setWorkspaces((current) => {
      const currentWorkspace = current[scope] || current.default
      const conversation = createConversation(currentWorkspace.model)
      return {
        ...current,
        [scope]: {
          ...currentWorkspace,
          conversations: [conversation, ...currentWorkspace.conversations],
          activeConversationId: conversation.id,
        },
      }
    })
  }, [setWorkspaces, scope])

  const selectConversation = useCallback((id) => {
    setWorkspaces((current) => {
      const currentWorkspace = current[scope] || current.default
      const conversation = currentWorkspace.conversations.find((item) => item.id === id)
      return conversation
        ? { ...current, [scope]: { ...currentWorkspace, activeConversationId: id, model: conversation.model } }
        : current
    })
  }, [setWorkspaces, scope])

  const updateConversation = useCallback((targetId, updater) => {
    setWorkspaces((current) => {
      const currentWorkspace = current[scope] || current.default
      const resolvedId = targetId || currentWorkspace.activeConversationId
      const conversations = currentWorkspace.conversations.map((conversation) => {
        if (conversation.id !== resolvedId) return conversation
        return { ...updater(conversation), updatedAt: Date.now() }
      })
      return { ...current, [scope]: { ...currentWorkspace, conversations } }
    })
  }, [setWorkspaces, scope])

  const addMessage = useCallback((message, conversationId) => {
    updateConversation(conversationId, (conversation) => {
      const messages = [...conversation.messages, message].slice(-200)
      const firstUserMessage = messages.find((item) => item.role === 'user' && typeof item.content === 'string')
      return {
        ...conversation,
        title: firstUserMessage?.content.slice(0, 42) || conversation.title,
        model: message.model || conversation.model,
        messages,
      }
    })
  }, [updateConversation])

  const clearConversation = useCallback(() => {
    updateConversation(null, (conversation) => ({ ...conversation, title: 'New conversation', messages: [] }))
  }, [updateConversation])

  const setModel = useCallback((model) => {
    setWorkspaces((current) => {
      const currentWorkspace = current[scope] || current.default
      const conversations = currentWorkspace.conversations.map((conversation) =>
        conversation.id === currentWorkspace.activeConversationId
          ? { ...conversation, model, updatedAt: Date.now() }
          : conversation,
      )
      return { ...current, [scope]: { ...currentWorkspace, model, conversations } }
    })
  }, [setWorkspaces, scope])

  return useMemo(() => ({
    scope,
    model: workspace.model,
    setModel,
    conversations: workspace.conversations,
    activeConversation,
    messages: activeConversation?.messages || [],
    addMessage,
    startConversation,
    selectConversation,
    clearConversation,
  }), [scope, workspace, activeConversation, setModel, addMessage, startConversation, selectConversation, clearConversation])
}

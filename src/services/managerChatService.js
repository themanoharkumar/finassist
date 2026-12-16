import api from './api.js'
// Never send manager identity or authority as trusted client fields. FastAPI validates JWT and scope.
export const sendManagerChatMessage = ({ message, selected_model, conversation_id, document_scope }) => api.post('/manager/chat', { message, selected_model, conversation_id, document_scope }).then(({ data }) => data)
export const getManagerChatHistory = () => api.get('/manager/chat/history').then(({ data }) => data)

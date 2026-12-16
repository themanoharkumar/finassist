import api from './api.js'
// No employee ID is accepted here; authorization and ownership belong to FastAPI/JWT.
export const sendEmployeeChatMessage = ({ message, selected_model, conversation_id }) => api.post('/employee/chat', { message, selected_model, conversation_id }).then(({ data }) => data)
export const getEmployeeChatHistory = () => api.get('/employee/chat/history').then(({ data }) => data)

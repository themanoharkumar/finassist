import api from './api.js'

// Future FastAPI contract. Frontend callers may send conversation_id, message, and model only.
// The server must derive user, role, employee, tenant, and document permissions from the JWT,
// and must validate both the model allowlist and conversation ownership on every request.
export const sendChatMessage = ({ conversation_id, message, model }) =>
  api.post('/chat', { conversation_id, message, model })

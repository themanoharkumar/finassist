import api from './api.js'
// The backend must derive manager and company access from the verified JWT.
export const getManagerDashboard = (params = {}) => api.get('/manager/dashboard', { params }).then(({ data }) => data)

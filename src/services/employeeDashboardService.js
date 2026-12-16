import api from './api.js'
// The backend must derive the employee identity from the authenticated JWT.
export const getEmployeeDashboard = () => api.get('/employee/dashboard').then(({ data }) => data)

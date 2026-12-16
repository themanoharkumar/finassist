import api from './api.js'
export const getEmployeeExpenses = (params = {}) => api.get('/employee/expenses', { params }).then(({ data }) => data)

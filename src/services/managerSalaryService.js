import api from './api.js'
// Employee identifiers are resource selectors only; FastAPI must authorize each request against the JWT.
export const getManagerEmployees = (params = {}) => api.get('/manager/employees', { params }).then(({ data }) => data)
export const getManagerEmployeeSalary = (employeeId, params = {}) => api.get(`/manager/employees/${encodeURIComponent(employeeId)}/salary`, { params }).then(({ data }) => data)
export const getManagerPayroll = (params = {}) => api.get('/manager/payroll', { params }).then(({ data }) => data)
export const createManagerPayroll = (payload) => api.post('/manager/payroll', payload).then(({ data }) => data)
export const getManagerPayrollRecord = (payrollId) => api.get(`/manager/payroll/${encodeURIComponent(payrollId)}`).then(({ data }) => data)
export const createManagerIncentive = (payload) => api.post('/manager/incentives', payload).then(({ data }) => data)
export const getManagerExpenses = (params = {}) => api.get('/manager/expenses', { params }).then(({ data }) => data)
export const approveManagerExpense = (expenseId, payload = {}) => api.patch(`/manager/expenses/${encodeURIComponent(expenseId)}/approve`, payload).then(({ data }) => data)
export const rejectManagerExpense = (expenseId, payload = {}) => api.patch(`/manager/expenses/${encodeURIComponent(expenseId)}/reject`, payload).then(({ data }) => data)

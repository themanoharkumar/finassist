import api from './api.js'

// Organization identity and permissions must be derived and enforced by FastAPI/JWT.
// These helpers intentionally send no organization or administrator ID from React.
export const getAdminDashboard = () => api.get('/admin/dashboard')
export const getDepartmentPerformance = (params) => api.get('/admin/dashboard/department-performance', { params })

export const getAdminEmployees = (params) => api.get('/admin/employees', { params })
export const createAdminEmployee = (payload) => api.post('/admin/employees', payload)
export const getAdminEmployee = (employeeId) => api.get(`/admin/employees/${encodeURIComponent(employeeId)}`)
export const updateAdminEmployee = (employeeId, payload) => api.put(`/admin/employees/${encodeURIComponent(employeeId)}`, payload)
export const deleteAdminEmployee = (employeeId) => api.delete(`/admin/employees/${encodeURIComponent(employeeId)}`)

export const getAdminFinanceSummary = (params) => api.get('/admin/finance/summary', { params })
export const getAdminExpenses = (params) => api.get('/admin/finance/expenses', { params })
export const createAdminExpense = (payload) => api.post('/admin/finance/expenses', payload)
export const updateAdminExpense = (expenseId, payload) => api.put(`/admin/finance/expenses/${encodeURIComponent(expenseId)}`, payload)
export const deleteAdminExpense = (expenseId) => api.delete(`/admin/finance/expenses/${encodeURIComponent(expenseId)}`)
export const uploadAdminExpenseReceipt = (formData) => api.post('/admin/finance/expenses/upload-receipt', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
export const getAdminExpenseReport = (params) => api.get('/admin/finance/expenses/report', { params, responseType: 'blob' })

export const getAdminDepartments = (params) => api.get('/admin/departments', { params })
export const createAdminDepartment = (payload) => api.post('/admin/departments', payload)
export const getAdminDepartment = (departmentId) => api.get(`/admin/departments/${encodeURIComponent(departmentId)}`)
export const updateAdminDepartment = (departmentId, payload) => api.put(`/admin/departments/${encodeURIComponent(departmentId)}`, payload)

export const getAdminProjects = (params) => api.get('/admin/projects', { params })
export const createAdminProject = (payload) => api.post('/admin/projects', payload)
export const getAdminProject = (projectId) => api.get(`/admin/projects/${encodeURIComponent(projectId)}`)
export const updateAdminProject = (projectId, payload) => api.put(`/admin/projects/${encodeURIComponent(projectId)}`, payload)

export const getAdminAnnualReport = (params) => api.get('/admin/reports/annual', { params })
export const getAdminMonthlyReport = (params) => api.get('/admin/reports/monthly', { params })
export const generateAdminReport = (payload) => api.post('/admin/reports/generate', payload, { responseType: 'blob' })
export const uploadAdminReport = (formData, onUploadProgress) => api.post('/admin/reports/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' }, onUploadProgress })

export const requestAdminFinancialForecast = (payload) => api.post('/admin/ai/financial-forecast', payload)
export const requestAdminProjectResearch = (payload) => api.post('/admin/ai/project-research', payload)
export const sendAdminChatMessage = (payload) => api.post('/admin/chat', payload)
export const getAdminChatHistory = (params) => api.get('/admin/chat/history', { params })

export const getAdminNotices = (params) => api.get('/admin/notices', { params })
export const createAdminNotice = (payload) => api.post('/admin/notices', payload)
export const updateAdminNotice = (noticeId, payload) => api.put(`/admin/notices/${encodeURIComponent(noticeId)}`, payload)
export const deleteAdminNotice = (noticeId) => api.delete(`/admin/notices/${encodeURIComponent(noticeId)}`)

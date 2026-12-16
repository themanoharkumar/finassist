import api from './api.js'
export const getManagerPersonalFinanceDashboard = (params = {}) => api.get('/manager/personal-finance/dashboard', { params }).then(({ data }) => data)
export const getManagerPersonalPayslips = (params = {}) => api.get('/manager/personal-finance/payslips', { params }).then(({ data }) => data)
export const getManagerPersonalFinanceReport = (params = {}) => api.get('/manager/personal-finance/report', { params }).then(({ data }) => data)

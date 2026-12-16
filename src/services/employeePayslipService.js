import api from './api.js'
export const getEmployeePayslips = (params = {}) => api.get('/employee/payslips', { params }).then(({ data }) => data)

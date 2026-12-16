import api from './api.js'
export const getEmployeeSalary = (params = {}) => api.get('/employee/salary', { params }).then(({ data }) => data)

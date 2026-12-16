import api from './api.js'
export const getManagerAttendance = (params = {}) => api.get('/manager/attendance', { params }).then(({ data }) => data)
export const getManagerAttendanceSummary = (params = {}) => api.get('/manager/attendance/summary', { params }).then(({ data }) => data)
export const getManagerEmployeeAttendance = (employeeId, params = {}) => api.get(`/manager/attendance/employee/${encodeURIComponent(employeeId)}`, { params }).then(({ data }) => data)
export const getManagerHolidays = (params = {}) => api.get('/manager/holidays', { params }).then(({ data }) => data)
export const createManagerHoliday = (payload) => api.post('/manager/holidays', payload).then(({ data }) => data)

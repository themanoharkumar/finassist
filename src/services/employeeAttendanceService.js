import api from './api.js'

// Employee identity and authorization must come from the verified JWT, never request parameters.
export const getEmployeeAttendanceSummary = (params = {}) => api.get('/employee/attendance/summary', { params }).then(({ data }) => data)
export const getEmployeeAttendanceCalendar = (params = {}) => api.get('/employee/attendance/calendar', { params }).then(({ data }) => data)
export const getEmployeeMonthlyAttendance = (params = {}) => api.get('/employee/attendance/monthly', { params }).then(({ data }) => data)
export const getEmployeeHolidays = (params = {}) => api.get('/employee/attendance/holidays', { params }).then(({ data }) => data)
export const getEmployeeAttendanceNotices = () => api.get('/employee/attendance/notices').then(({ data }) => data)
export const getEmployeeLeaves = () => api.get('/employee/leaves').then(({ data }) => data)
export const requestEmployeeLeave = (payload) => api.post('/employee/leaves/request', payload).then(({ data }) => data)
export const getEmployeeLeaveHistory = () => api.get('/employee/leaves/history').then(({ data }) => data)
export const getEmployeeAttendanceReport = (params = {}) => api.get('/employee/attendance/report', { params }).then(({ data }) => data)
export const downloadEmployeeAttendanceReport = (payload) => api.post('/employee/attendance/report/download', payload, { responseType: 'blob' }).then(({ data }) => data)

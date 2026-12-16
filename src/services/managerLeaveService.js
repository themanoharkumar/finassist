import api from './api.js'
export const getManagerLeaves = (params = {}) => api.get('/manager/leaves', { params }).then(({ data }) => data)
export const approveManagerLeave = (leaveId, payload = {}) => api.patch(`/manager/leaves/${encodeURIComponent(leaveId)}/approve`, payload).then(({ data }) => data)
export const rejectManagerLeave = (leaveId, payload = {}) => api.patch(`/manager/leaves/${encodeURIComponent(leaveId)}/reject`, payload).then(({ data }) => data)

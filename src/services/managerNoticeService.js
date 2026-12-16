import api from './api.js'
export const getManagerNotices = (params = {}) => api.get('/manager/notices', { params }).then(({ data }) => data)
export const createManagerNotice = (payload) => api.post('/manager/notices', payload).then(({ data }) => data)
export const updateManagerNotice = (noticeId, payload) => api.put(`/manager/notices/${encodeURIComponent(noticeId)}`, payload).then(({ data }) => data)
export const deleteManagerNotice = (noticeId) => api.delete(`/manager/notices/${encodeURIComponent(noticeId)}`).then(({ data }) => data)

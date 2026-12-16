import api from './api.js'
export const getManagerTasks = (params = {}) => api.get('/manager/tasks', { params }).then(({ data }) => data)
export const createManagerTask = (payload) => api.post('/manager/tasks', payload).then(({ data }) => data)
export const updateManagerTask = (taskId, payload) => api.put(`/manager/tasks/${encodeURIComponent(taskId)}`, payload).then(({ data }) => data)
export const deleteManagerTask = (taskId) => api.delete(`/manager/tasks/${encodeURIComponent(taskId)}`).then(({ data }) => data)

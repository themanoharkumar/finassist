import api from './api.js'
export const getManagerQueries = (params = {}) => api.get('/manager/queries', { params }).then(({ data }) => data)
export const getManagerQuery = (queryId) => api.get(`/manager/queries/${encodeURIComponent(queryId)}`).then(({ data }) => data)
export const replyToManagerQuery = (queryId, payload) => api.post(`/manager/queries/${encodeURIComponent(queryId)}/reply`, payload).then(({ data }) => data)
export const updateManagerQueryStatus = (queryId, payload) => api.patch(`/manager/queries/${encodeURIComponent(queryId)}/status`, payload).then(({ data }) => data)

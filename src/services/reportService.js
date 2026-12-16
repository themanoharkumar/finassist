import api from './api.js'

export const getReports = () => api.get('/reports')
export const uploadReport = (file) => {
  const data = new FormData()
  data.append('file', file)
  return api.post('/reports/upload', data, { headers: { 'Content-Type': 'multipart/form-data' } })
}

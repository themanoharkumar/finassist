import api from './api.js'
export const getEmployeeDocuments = () => api.get('/employee/documents').then(({ data }) => data)
export const generateEmployeeFinancialReport = (payload) => api.post('/employee/documents/generate-report', payload, { responseType: 'blob' }).then(({ data }) => data)
export const uploadEmployeeDocument = (file, onUploadProgress) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/employee/documents/upload', form, { headers: { 'Content-Type': 'multipart/form-data' }, onUploadProgress }).then(({ data }) => data)
}

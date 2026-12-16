import api from './api.js'

export const getManagerCompanyDocuments = (params = {}) =>
  api.get('/manager/documents/company', { params }).then(({ data }) => data)
export const getManagerEmployeeDocuments = (params = {}) =>
  api.get('/manager/documents/employees', { params }).then(({ data }) => data)
export const uploadManagerDocument = (file, metadata = {}, onUploadProgress) => {
  const form = new FormData()
  form.append('file', file)
  if (metadata && typeof metadata === 'object') {
    Object.entries(metadata).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        form.append(key, value)
      }
    })
  }
  return api
    .post('/manager/documents/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
      onUploadProgress,
    })
    .then(({ data }) => data)
}
export const generateManagerFinancialReport = (payload) =>
  api
    .post('/manager/documents/generate-report', payload, {
      responseType: 'blob',
      timeout: 60000,
    })
    .then(({ data }) => data)

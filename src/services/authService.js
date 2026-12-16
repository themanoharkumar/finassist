import api from './api.js'

// The server determines the account role from the pre-provisioned employee record.
export const authenticateWithBackend = ({ identifier, password }) =>
  api.post('/auth/login', { identifier, password })

export const registerWithBackend = ({ fullName, email, employeeCode, password }) => {
  const payload = { email, password }
  if (fullName) payload.full_name = fullName
  if (employeeCode) payload.employee_code = employeeCode
  return api.post('/auth/register', payload)
}

export const requestPasswordReset = ({ identifier }) =>
  api.post('/auth/forgot-password', { identifier })

import axios from 'axios'

export const TOKEN_KEY = 'finassist.accessToken'

const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/forgot-password']

function resolveBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim()
  if (configured) return configured
  if (import.meta.env.DEV) return 'http://127.0.0.1:8000/api'
  // Fail loudly in misconfigured production builds instead of sending credentials to localhost HTTP.
  console.error('VITE_API_BASE_URL is not configured for this build.')
  return '/api'
}

function isPublicAuthRequest(url) {
  if (!url) return false
  return PUBLIC_AUTH_PATHS.some((path) => url === path || url.startsWith(`${path}?`))
}

const api = axios.create({
  baseURL: resolveBaseUrl(),
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  if (config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type']
  }
  if (!isPublicAuthRequest(config.url)) {
    const token = window.sessionStorage.getItem(TOKEN_KEY)
    if (token && token !== 'undefined' && token !== 'null') {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const requestUrl = error.config?.url
    // Do not wipe an existing active session when someone mistypes credentials on /auth/login.
    if (status === 401 && !isPublicAuthRequest(requestUrl)) {
      window.sessionStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(new Event('finassist:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export default api

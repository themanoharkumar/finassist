import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import api, { TOKEN_KEY } from '../services/api.js'
import { authenticateWithBackend } from '../services/authService.js'

const AuthContext = createContext(null)

function normalizeProfile(profile) {
  if (!profile || typeof profile !== 'object') {
    throw new Error('Invalid user profile received from server.')
  }
  return { ...profile, name: profile.full_name || profile.name || profile.email || 'User' }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [demoPreview, setDemoPreview] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const sessionEpochRef = useRef(0)

  const clearSession = useCallback(() => {
    sessionEpochRef.current += 1
    window.sessionStorage.removeItem(TOKEN_KEY)
    setUser(null)
    setDemoPreview(null)
    // Reset in-memory AI chat threads on logout/session expiry (DATA-001).
    window.dispatchEvent(new Event('finassist:session-reset'))
  }, [])

  useEffect(() => {
    let mounted = true
    const controller = new AbortController()
    const startEpoch = sessionEpochRef.current

    const handleUnauthorized = () => {
      if (mounted) clearSession()
    }

    window.addEventListener('finassist:unauthorized', handleUnauthorized)

    const restoreSession = async () => {
      const token = window.sessionStorage.getItem(TOKEN_KEY)
      if (!token || token === 'undefined' || token === 'null') {
        window.sessionStorage.removeItem(TOKEN_KEY)
        if (mounted) setIsLoading(false)
        return
      }

      try {
        const { data: profile } = await api.get('/auth/me', { signal: controller.signal })
        if (mounted && sessionEpochRef.current === startEpoch) {
          setUser(normalizeProfile(profile))
        }
      } catch (error) {
        if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') return
        if (mounted && sessionEpochRef.current === startEpoch) {
          const status = error?.response?.status
          if (status === 401 || status === 403 || !error?.response) {
            clearSession()
          } else {
            clearSession()
          }
        }
      } finally {
        if (mounted && sessionEpochRef.current === startEpoch) {
          setIsLoading(false)
        }
      }
    }

    restoreSession()
    return () => {
      mounted = false
      controller.abort()
      window.removeEventListener('finassist:unauthorized', handleUnauthorized)
    }
  }, [clearSession])

  const login = useCallback(async ({ identifier, password }) => {
    const attemptEpoch = sessionEpochRef.current + 1
    sessionEpochRef.current = attemptEpoch
    setIsLoading(true)
    try {
      const { data: session } = await authenticateWithBackend({ identifier, password })
      if (!session || typeof session.access_token !== 'string' || !session.access_token.trim()) {
        throw new Error('Authentication response did not include a valid access token.')
      }
      if (sessionEpochRef.current !== attemptEpoch) return null
      window.sessionStorage.setItem(TOKEN_KEY, session.access_token)
      // Use the employee profile returned by /auth/login directly to avoid a redundant round-trip.
      const profile =
        session.employee && typeof session.employee === 'object'
          ? session.employee
          : (await api.get('/auth/me')).data
      if (sessionEpochRef.current !== attemptEpoch) return null
      const authenticatedUser = normalizeProfile(profile)
      setUser(authenticatedUser)
      setDemoPreview(null)
      window.dispatchEvent(new Event('finassist:session-reset'))
      return authenticatedUser
    } catch (error) {
      if (sessionEpochRef.current === attemptEpoch) {
        clearSession()
      }
      throw error
    } finally {
      if (sessionEpochRef.current === attemptEpoch) {
        setIsLoading(false)
      }
    }
  }, [clearSession])

  const logout = useCallback(async () => {
    try {
      const token = window.sessionStorage.getItem(TOKEN_KEY)
      if (token && token !== 'undefined' && token !== 'null') {
        await api.post('/auth/logout')
      }
    } catch {
      // Local sign-out must still complete if the API is unavailable.
    } finally {
      clearSession()
    }
  }, [clearSession])

  const updateUser = useCallback((profile) => {
    if (profile && typeof profile === 'object') {
      setUser(normalizeProfile(profile))
    }
  }, [])

  const value = useMemo(() => ({
    user,
    isLoading,
    demoPreview,
    login,
    logout,
    updateUser,
    beginDemoPreview: (role, identifier) => setDemoPreview({ role, identifier }),
    endDemoPreview: () => setDemoPreview(null),
  }), [user, isLoading, demoPreview, login, logout, updateUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}

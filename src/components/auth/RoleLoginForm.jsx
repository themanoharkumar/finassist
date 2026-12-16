import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { normalizeRole } from './RequireAuth.jsx'
import { formatApiError } from '../../utils/apiError.js'
import { ErrorNotice, Field } from '../ui/LedgerUI.jsx'

const VALID_ROLES = new Set(['employee', 'manager', 'administrator'])

export default function RoleLoginForm({ role, title, description, identifierLabel, identifierName, identifierType = 'text', placeholder }) {
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const identifierField = form.elements.namedItem(identifierName)
    const identifier = identifierField?.value?.trim() || ''
    const password = form.elements.namedItem('password')?.value || ''

    if (!identifier) {
      identifierField?.setCustomValidity('Enter your ID or email to continue.')
      identifierField?.reportValidity()
      return
    }

    identifierField?.setCustomValidity('')
    setError('')
    setIsSubmitting(true)

    try {
      const profile = await login({ identifier, password })
      if (!profile) return
      form.reset()
      const rolePath = normalizeRole(profile.role)
      navigate(VALID_ROLES.has(rolePath) ? `/${rolePath}/dashboard` : '/')
    } catch (requestError) {
      setError(formatApiError(requestError, 'Unable to sign in. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="coral-stationery w-full p-7 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">{title}</h1>
      <p className="mt-1.5 text-sm text-[var(--color-muted)]">{description}</p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label={identifierLabel}>
          <input
            name={identifierName}
            type={identifierType}
            required
            autoComplete="username"
            placeholder={placeholder}
            className="coral-input"
            onChange={(event) => {
              event.currentTarget.setCustomValidity('')
              setError('')
            }}
          />
        </Field>

        <Field label="Password">
          <div className="relative">
            <input
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              maxLength={128}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="coral-input pr-11"
              onChange={() => setError('')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>

        {role !== 'administrator' && (
          <div className="flex justify-end">
            <Link to={`/forgot-password/${role}`} className="text-xs font-medium text-[var(--color-muted)] underline underline-offset-4 hover:text-[var(--color-ink)]">
              Forgot password?
            </Link>
          </div>
        )}

        <ErrorNotice message={error} />

        <button type="submit" disabled={isSubmitting} className="coral-btn coral-btn-primary w-full">
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between border-t border-[var(--color-rule)] pt-4 text-xs text-[var(--color-muted)]">
        <Link to="/" className="underline underline-offset-4 hover:text-[var(--color-ink)]">Back to roles</Link>
        <Link to="/register" className="underline underline-offset-4 hover:text-[var(--color-ink)]">Create account</Link>
      </div>
    </section>
  )
}

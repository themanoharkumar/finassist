import { useState } from 'react'
import { Link } from 'react-router-dom'
import { registerWithBackend } from '../services/authService.js'
import { formatApiError } from '../utils/apiError.js'
import { ErrorNotice, Field, SuccessNotice } from '../components/ui/LedgerUI.jsx'

export default function Register() {
  const [notice, setNotice] = useState('')
  const [isError, setIsError] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setNotice('')
    setIsError(false)
    setIsSubmitting(true)

    try {
      const { data } = await registerWithBackend({
        fullName: String(values.get('full_name') || '').trim(),
        email: String(values.get('email') || '').trim(),
        employeeCode: String(values.get('employee_code') || '').trim(),
        password: String(values.get('password') || ''),
      })
      form.reset()
      setNotice(data.message || 'Account created. You can now sign in.')
    } catch (error) {
      setIsError(true)
      setNotice(formatApiError(error, 'Could not create the account. Check your details and try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="coral-stationery w-full p-7 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">Create your account</h1>
      <p className="mt-1.5 text-sm text-[var(--color-muted)]">
        New sign-ups receive employee access. Manager and administrator roles are assigned internally.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Full name">
          <input name="full_name" type="text" autoComplete="name" required minLength={2} maxLength={150} placeholder="Your full name" className="coral-input" />
        </Field>
        <Field label="Work email">
          <input name="email" type="email" autoComplete="email" required placeholder="name@company.com" className="coral-input" />
        </Field>
        <Field label="Password" hint="Minimum 8 characters">
          <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} placeholder="Create a password" className="coral-input" />
        </Field>

        {isError ? <ErrorNotice message={notice} /> : <SuccessNotice message={notice} />}

        <button type="submit" disabled={isSubmitting} className="coral-btn coral-btn-primary w-full">
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between border-t border-[var(--color-rule)] pt-4 text-xs text-[var(--color-muted)]">
        <Link to="/login/employee" className="underline underline-offset-4 hover:text-[var(--color-ink)]">Sign in instead</Link>
        <Link to="/" className="underline underline-offset-4 hover:text-[var(--color-ink)]">All roles</Link>
      </div>
    </section>
  )
}

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Field, SuccessNotice } from '../components/ui/LedgerUI.jsx'

export default function ForgotPassword() {
  const { role = 'employee' } = useParams()
  const [submitted, setSubmitted] = useState(false)
  const submit = (event) => {
    event.preventDefault()
    event.currentTarget.reset()
    setSubmitted(true)
  }

  return (
    <section className="coral-stationery w-full p-7 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">Reset password</h1>
      <p className="mt-1.5 text-sm text-[var(--color-muted)]">
        Email delivery is not connected yet. Enter your work email below or ask your administrator to update your credentials.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Work email or employee ID">
          <input name="identifier" type="text" required placeholder="name@company.com" className="coral-input" />
        </Field>
        {submitted && (
          <SuccessNotice message="Contact your organization administrator to reset your password while SMTP email delivery is unconfigured." />
        )}
        <button type="submit" className="coral-btn coral-btn-primary w-full">
          Request assistance
        </button>
      </form>

      <div className="mt-6 border-t border-[var(--color-rule)] pt-4 text-xs text-[var(--color-muted)]">
        <Link to={`/login/${role}`} className="underline underline-offset-4 hover:text-[var(--color-ink)]">
          Back to sign in
        </Link>
      </div>
    </section>
  )
}

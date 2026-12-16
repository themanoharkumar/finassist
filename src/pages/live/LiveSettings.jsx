import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatApiError } from '../../utils/apiError.js'
import {
  ErrorNotice,
  Field,
  PageHeader,
  StatusStamp,
  SuccessNotice,
  fmtDate,
} from '../../components/ui/LedgerUI.jsx'

export default function LiveSettings({ role }) {
  const isAdmin = role === 'administrator'
  const { user, logout, updateUser } = useAuth()
  const navigate = useNavigate()
  const [org, setOrg] = useState(null)
  const [shifts, setShifts] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [orgRes, shiftRes, annRes] = await Promise.all([
        api.get('/organization/'),
        api.get('/organization/shifts'),
        api.get('/announcements/'),
      ])
      setOrg(orgRes.data)
      setShifts(Array.isArray(shiftRes.data) ? shiftRes.data : [])
      setAnnouncements(Array.isArray(annRes.data) ? annRes.data : [])
    } catch (err) {
      setError(formatApiError(err, 'Could not load settings.'))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const saveProfile = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError('')
    try {
      const { data } = await api.patch('/auth/me', {
        full_name: String(f.get('full_name') || '').trim(),
        phone: String(f.get('phone') || '').trim(),
      })
      updateUser(data)
      setNotice('Profile saved.')
    } catch (err) {
      setError(formatApiError(err, 'Could not update profile.'))
    } finally {
      setBusy(false)
    }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError('')
    try {
      await api.post('/auth/change-password', {
        current_password: String(f.get('current_password')),
        new_password: String(f.get('new_password')),
      })
      await logout()
      navigate(`/login/${role}`)
    } catch (err) {
      setError(formatApiError(err, 'Could not change password.'))
    } finally {
      setBusy(false)
    }
  }

  const saveOrg = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError('')
    try {
      const { data } = await api.put('/organization/', {
        name: String(f.get('name') || '').trim(),
        email: String(f.get('email') || '').trim() || null,
        phone: String(f.get('phone') || '').trim() || null,
        address: String(f.get('address') || '').trim() || null,
      })
      setOrg(data)
      setNotice('Organization details updated.')
    } catch (err) {
      setError(formatApiError(err, 'Could not update organization.'))
    } finally {
      setBusy(false)
    }
  }

  const addShift = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError('')
    try {
      await api.post('/organization/shifts', {
        shift_name: String(f.get('shift_name') || '').trim(),
        start_time: String(f.get('start_time')),
        end_time: String(f.get('end_time')),
      })
      e.currentTarget.reset()
      setNotice('Office shift added.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not create shift.'))
    } finally {
      setBusy(false)
    }
  }

  const publishNotice = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError('')
    try {
      await api.post('/announcements/', {
        title: String(f.get('title') || '').trim(),
        description: String(f.get('description') || '').trim(),
        priority: String(f.get('priority') || 'normal'),
        category: String(f.get('category') || 'general'),
      })
      e.currentTarget.reset()
      setNotice('Announcement published.')
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not publish announcement.'))
    } finally {
      setBusy(false)
    }
  }

  const deleteAnnouncement = async (id) => {
    setError('')
    try {
      await api.delete(`/announcements/${id}`)
      await load()
    } catch (err) {
      setError(formatApiError(err, 'Could not delete announcement.'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAdmin ? 'Settings' : 'Profile settings'}
        description={isAdmin ? 'Manage your account, organization profile, shifts, and announcements.' : 'Update your contact details and account password.'}
      />
      <ErrorNotice message={error} />
      <SuccessNotice message={notice} onDismiss={() => setNotice('')} />

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="coral-sheet space-y-4 p-5">
          <h2 className="text-base font-semibold text-[var(--color-ink)]">Your profile</h2>
          <Field label="Full name"><input name="full_name" defaultValue={user?.full_name || user?.name || ''} required minLength={2} className="coral-input" /></Field>
          <Field label="Email"><input value={user?.email || ''} disabled className="coral-input" /></Field>
          <Field label="Phone"><input name="phone" defaultValue={user?.phone || ''} className="coral-input" /></Field>
          <button type="submit" disabled={busy} className="coral-btn coral-btn-primary">Save profile</button>
        </form>

        <form onSubmit={changePassword} className="coral-sheet space-y-4 p-5">
          <h2 className="text-base font-semibold text-[var(--color-ink)]">Change password</h2>
          <Field label="Current password"><input name="current_password" type="password" required maxLength={128} className="coral-input" /></Field>
          <Field label="New password" hint="Minimum 8 characters. Signs you out after saving."><input name="new_password" type="password" required minLength={8} maxLength={128} className="coral-input" /></Field>
          <button type="submit" disabled={busy} className="coral-btn coral-btn-secondary">Update password</button>
        </form>
      </div>

      {isAdmin && org && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={saveOrg} className="coral-sheet space-y-4 p-5">
            <h2 className="text-base font-semibold text-[var(--color-ink)]">Organization details</h2>
            <Field label="Organization name"><input name="name" defaultValue={org.name || ''} required minLength={2} className="coral-input" /></Field>
            <Field label="Contact email"><input name="email" type="email" defaultValue={org.email || ''} className="coral-input" /></Field>
            <Field label="Phone"><input name="phone" defaultValue={org.phone || ''} className="coral-input" /></Field>
            <Field label="Address"><textarea name="address" defaultValue={org.address || ''} className="coral-textarea" /></Field>
            <button type="submit" disabled={busy} className="coral-btn coral-btn-primary">Save organization</button>
          </form>

          <section className="coral-sheet space-y-4 p-5">
            <h2 className="text-base font-semibold text-[var(--color-ink)]">Office shifts</h2>
            <form onSubmit={addShift} className="grid gap-3 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-end">
              <Field label="Shift name"><input name="shift_name" required minLength={2} className="coral-input" /></Field>
              <Field label="Start"><input name="start_time" type="time" required className="coral-input fig" /></Field>
              <Field label="End"><input name="end_time" type="time" required className="coral-input fig" /></Field>
              <button type="submit" disabled={busy} className="coral-btn coral-btn-secondary">Add</button>
            </form>
            {shifts.length ? (
              <ul className="divide-y divide-[var(--color-rule)] border-t border-[var(--color-rule)]">
                {shifts.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="font-medium text-[var(--color-ink)]">{s.shift_name}</span>
                    <span className="fig text-xs text-[var(--color-muted)]">{s.start_time} to {s.end_time}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--color-muted)]">No shifts configured yet.</p>
            )}
          </section>
        </div>
      )}

      {isAdmin && (
        <section className="coral-sheet p-5">
          <h2 className="text-base font-semibold text-[var(--color-ink)]">Company announcements</h2>
          <form onSubmit={publishNotice} className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Title"><input name="title" required minLength={2} className="coral-input" /></Field>
            <Field label="Priority">
              <select name="priority" defaultValue="normal" className="coral-select">
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Message"><textarea name="description" required minLength={3} className="coral-textarea" /></Field>
            </div>
            <div><button type="submit" disabled={busy} className="coral-btn coral-btn-primary">Publish notice</button></div>
          </form>
          {announcements.length > 0 && (
            <div className="mt-5 divide-y divide-[var(--color-rule)] border-t border-[var(--color-rule)]">
              {announcements.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-medium text-[var(--color-ink)]">{a.title}</p>
                    <p className="text-xs text-[var(--color-muted)]">{fmtDate(a.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusStamp status={a.priority} />
                    <button type="button" onClick={() => deleteAnnouncement(a.id)} className="coral-btn coral-btn-danger min-h-8 px-2.5 text-xs">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

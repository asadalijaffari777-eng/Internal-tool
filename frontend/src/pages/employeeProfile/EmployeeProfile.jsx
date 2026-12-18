import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import styles from './EmployeeProfile.module.css'
import {
  getHistoryRequest,
  changePasswordRequest
} from '../../services/api'

function formatMinutes(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

function EmployeeProfile() {
  const context = useOutletContext()
  const user = context?.user

  const [month, setMonth] = useState(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const current = new Date().toISOString().slice(0, 7)
        setMonth(await getHistoryRequest(current))
      } catch (err) {
        console.error(err)
      }
    }
    load()
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match')
      return
    }

    setSaving(true)
    try {
      await changePasswordRequest(currentPassword, newPassword)
      setMessage('Password changed')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const roleText = user?.role === 'ADMIN' ? 'Admin' : 'Employee'

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Profile</h1>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>My details</h2>
        <div className={styles.row}>
          <span>Name</span>
          <strong>{user?.name || '--'}</strong>
        </div>
        <div className={styles.row}>
          <span>Email</span>
          <strong>{user?.email || '--'}</strong>
        </div>
        <div className={styles.row}>
          <span>Role</span>
          <strong>{roleText}</strong>
        </div>
        {month && (
          <div className={styles.row}>
            <span>Daily target</span>
            <strong>{formatMinutes(month.requiredMinutes)}</strong>
          </div>
        )}
        <p className={styles.note}>
          To change your name or email, ask your admin.
        </p>
      </section>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>This month</h2>
        {month ? (
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span>Days worked</span>
              <strong>{month.summary.daysWorked}</strong>
            </div>
            <div className={styles.stat}>
              <span>Low work</span>
              <strong className={styles.short}>
                {formatMinutes(month.summary.totalShortMinutes)}
              </strong>
            </div>
            <div className={styles.stat}>
              <span>Overtime</span>
              <strong className={styles.over}>
                {formatMinutes(month.summary.totalOvertimeMinutes)}
              </strong>
            </div>
          </div>
        ) : (
          <p className={styles.note}>Loading...</p>
        )}
      </section>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Change password</h2>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.label}>
            Current password
            <input
              type="password"
              className={styles.input}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>

          <label className={styles.label}>
            New password (at least 8 characters)
            <input
              type="password"
              className={styles.input}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>

          <label className={styles.label}>
            Repeat new password
            <input
              type="password"
              className={styles.input}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>

          {error && <p className={styles.error} role="alert">{error}</p>}
          {message && <p className={styles.success}>{message}</p>}

          <button className={styles.primary} disabled={saving} type="submit">
            {saving ? 'Saving...' : 'Change password'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default EmployeeProfile
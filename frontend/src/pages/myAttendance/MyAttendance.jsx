import { useEffect, useState } from 'react'
import styles from './MyAttendance.module.css'
import { getHistoryRequest } from '../../services/api'

function formatMinutes(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

function formatTime(value) {
  if (!value) return '--'
  return new Date(value).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  })
}

function MyAttendance() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError('')
      try {
        setData(await getHistoryRequest(month))
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [month])

  function resultCell(day) {
    if (day.result === 'PENDING') {
      return (
        <span className={styles.progress}>
          Pending: {formatMinutes(-day.diffMinutes)} left, can resume today
        </span>
      )
    }
    if (day.result === 'NO_CHECKOUT') {
      return <span className={styles.progress}>No check-out recorded</span>
    }
    if (day.result === 'IN_PROGRESS') {
      return <span className={styles.progress}>In progress</span>
    }
    if (day.result === 'SHORT') {
      return <span className={styles.short}>Short by {formatMinutes(-day.diffMinutes)}</span>
    }
    if (day.result === 'OVERTIME') {
      return <span className={styles.over}>Overtime +{formatMinutes(day.diffMinutes)}</span>
    }
    return <span className={styles.full}>Complete</span>
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>My attendance</h1>
          {data && (
            <div className={styles.sub}>
              Daily target: {formatMinutes(data.requiredMinutes)}
            </div>
          )}
        </div>
        <input
          type="month"
          className={styles.month}
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
      </header>

      {error && <p className={styles.error}>{error}</p>}
      {loading && <p className={styles.sub}>Loading...</p>}

      {data && !loading && (
        <>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span>Days worked</span>
              <strong>{data.summary.daysWorked}</strong>
            </div>
            <div className={styles.stat}>
              <span>Total counted</span>
              <strong>{formatMinutes(data.summary.totalWorkedMinutes)}</strong>
            </div>
            <div className={styles.stat}>
              <span>Low work (short)</span>
              <strong className={styles.short}>
                {formatMinutes(data.summary.totalShortMinutes)}
              </strong>
            </div>
            <div className={styles.stat}>
              <span>Overtime</span>
              <strong className={styles.over}>
                {formatMinutes(data.summary.totalOvertimeMinutes)}
              </strong>
            </div>
          </div>

          <section className={styles.card}>
            {data.days.length === 0 ? (
              <p className={styles.sub}>No attendance this month.</p>
            ) : (
              <div className={styles.scroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Check-in</th>
                      <th>Check-out</th>
                      <th>Counted</th>
                      <th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.days.map((day) => (
                      <tr key={day.date}>
                        <td>{formatDate(day.date)}</td>
                        <td>{formatTime(day.checkInAt)}</td>
                        <td>{formatTime(day.checkOutAt)}</td>
                        <td>
                          {day.workedMinutes === null
                            ? '--'
                            : formatMinutes(day.workedMinutes)}
                        </td>
                        <td>{resultCell(day)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

export default MyAttendance
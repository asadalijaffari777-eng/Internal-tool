import { useEffect, useState } from 'react'
import styles from './AdminDashboard.module.css'
import StatCard from '../../components/statcard-component/StatCard.jsx'
import AttendanceList from '../../components/attendanceList-component/AttendanceList.jsx'
import { getAdminDayRequest } from '../../services/api'

function AdminDashboard() {
  const [stats, setStats] = useState([])
  const [attendance, setAttendance] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const data = await getAdminDayRequest()
        setStats(data.stats)
        setAttendance(data.rows)
        setError('')
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    load()
    const id = setInterval(load, 30000) // refresh every 30 seconds
    return () => clearInterval(id)
  }, [])

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  })

  return (
    <div className={styles.page}>
      <header>
        <h1 className={styles.title}>Today's overview</h1>
        <div className={styles.date}>{today}</div>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}

      {loading ? (
        <p className={styles.note}>Loading...</p>
      ) : (
        <>
          <section className={styles.stats}>
            {stats.map((item) => (
              <StatCard key={item.id} label={item.label} value={item.value} />
            ))}
          </section>

          <AttendanceList rows={attendance} />
        </>
      )}
    </div>
  )
}

export default AdminDashboard
import { useEffect, useState } from 'react'
import styles from './AttendancePage.module.css'
import AttendanceList from '../../components/attendanceList-component/AttendanceList.jsx'
import { getAdminDayRequest } from '../../services/api'

const statuses = [
  'All',
  'Working',
  'On break',
  'Late',
  'Checked out',
  'No check-out',
  'Absent'
]

// Today as 2026-12-15 using the browser's local date (not UTC)
function todayText() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function AttendancePage() {
  const [date, setDate] = useState(todayText())
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All')

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Loads the chosen day from the server whenever the date changes
  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await getAdminDayRequest(date)
        if (!cancelled) setRows(data.rows)
      } catch (err) {
        if (!cancelled) {
          setRows([])
          setError(err.message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    // An empty date box means "today", so the server default is used
    load()
    return () => {
      cancelled = true
    }
  }, [date])

  const filtered = rows.filter((row) => {
    const matchesName = row.name.toLowerCase().includes(search.trim().toLowerCase())
    const matchesStatus = status === 'All' || row.status === status
    return matchesName && matchesStatus
  })

  return (
    <div className={styles.page}>
      <header>
        <h1 className={styles.title}>Attendance</h1>
        <div className={styles.subtitle}>{filtered.length} records</div>
      </header>

      <section className={styles.filters}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="filter-date">Date</label>
          <input
            id="filter-date"
            className={styles.input}
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <button
            type="button"
            className={styles.linkButton}
            onClick={() => setDate(todayText())}
          >
            Today
          </button>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="filter-search">Employee</label>
          <input
            id="filter-search"
            className={styles.input}
            type="text"
            placeholder="Search by name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            className={styles.input}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {statuses.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
      </section>

      {error && <p className={styles.error} role="alert">{error}</p>}

      {loading ? (
        <p className={styles.note}>Loading...</p>
      ) : (
        <AttendanceList rows={filtered} title="Attendance records" showDate />
      )}
    </div>
  )
}

export default AttendancePage
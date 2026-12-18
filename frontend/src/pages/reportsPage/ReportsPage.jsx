import { useEffect, useState } from 'react'
import styles from './ReportsPage.module.css'
import StatCard from '../../components/statcard-component/StatCard.jsx'
import ReportTable from '../../components/reportTable-component/ReportTable.jsx'
import { getAdminReportRequest } from '../../services/api'

function ReportsPage() {
  const [period, setPeriod] = useState('week')
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      setReport(null)
      setError('')
      try {
        const data = await getAdminReportRequest(period)
        if (!cancelled) setReport(data)
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [period])

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Reports</h1>
          <div className={styles.subtitle}>Hours and attendance totals per employee</div>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="report-period">Period</label>
          <select
            id="report-period"
            className={styles.input}
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="week">This week</option>
            <option value="month">This month</option>
          </select>
        </div>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {!report && !error && <p className={styles.note}>Loading...</p>}

      {report && (
        <>
          <section className={styles.stats}>
            {report.stats.map((item) => (
              <StatCard key={item.id} label={item.label} value={item.value} />
            ))}
          </section>

          <ReportTable rows={report.rows} />
        </>
      )}
    </div>
  )
}

export default ReportsPage
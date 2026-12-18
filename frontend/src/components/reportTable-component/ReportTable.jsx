import styles from './ReportTable.module.css'

function ReportTable({ rows }) {
  // The biggest number of hours in the list, used to size the bars
  const maxHours = Math.max(0, ...rows.map((row) => row.hours))

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>Per employee</h2>

      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Days present</th>
              <th>Hours worked</th>
              <th>Late</th>
              <th>Absent</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.name}</td>
                <td>{row.daysPresent}</td>
                <td>
                  <div className={styles.hours}>
                    <span className={styles.hoursText}>{row.hours}h</span>
                    <div className={styles.bar} aria-hidden="true">
                      <div
                        className={styles.fill}
                        style={{ width: `${maxHours > 0 ? (row.hours / maxHours) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td>{row.late}</td>
                <td>{row.absent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default ReportTable

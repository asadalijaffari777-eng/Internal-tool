import styles from './AttendanceList.module.css'

// Picks the right color class for each status text
const statusClass = {
  'Working': styles.working,
  'On break': styles.onBreak,
  'Late': styles.late,
  'Checked out': styles.checkedOut,
  'No check-out': styles.late,
  'Absent': styles.absent,
  'Day off': styles.checkedOut,
  'Upcoming': styles.checkedOut
}

// Turns '2026-12-14' into '14 Dec 2026'.
// The 'T00:00:00' makes the browser read it as a local date,
// otherwise some time zones would show the day before.
function formatDate(text) {
  return new Date(text + 'T00:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

function AttendanceList({ rows, title = 'Attendance today', showDate = false }) {
  return (
    <section className={styles.card}>
      <h2 className={styles.title}>{title}</h2>

      {rows.length === 0 ? (
        <p className={styles.empty}>No records to show.</p>
      ) : (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                {showDate && <th>Date</th>}
                <th>Employee</th>
                <th>Check-in</th>
                <th>Check-out</th>
                <th>Break</th>
                <th>Worked</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  {showDate && <td>{formatDate(row.date)}</td>}
                  <td>{row.name}</td>
                  <td>{row.checkIn}</td>
                  <td>{row.checkOut}</td>
                  <td>{row.breakTime}</td>
                  <td>{row.workedTime}</td>
                  <td>
                    <span className={`${styles.pill} ${statusClass[row.status] || ''}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default AttendanceList

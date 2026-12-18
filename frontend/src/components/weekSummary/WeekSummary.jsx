import { useEffect, useState } from 'react'
import styles from './WeekSummary.module.css'
import { getWeekRequest } from '../../services/api'

function formatMinutes(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

function dayName(text) {
  return new Date(text + 'T00:00:00').toLocaleDateString('en-GB', {
    weekday: 'short'
  })
}

function dayDate(text) {
  return new Date(text + 'T00:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short'
  })
}

// Text and color for each day's result
function getTag(day) {
  switch (day.result) {
    case 'FULL':
      return { text: 'Complete', tone: 'good' }
    case 'OVERTIME':
      return {
        text:
          day.coveredMinutes > 0
            ? `Covers ${formatMinutes(day.coveredMinutes)}, +${formatMinutes(day.diffMinutes)}`
            : `+${formatMinutes(day.diffMinutes)} overtime`,
        tone: 'good'
      }
    case 'MAKEUP':
      return { text: `Covers ${formatMinutes(day.coveredMinutes)}`, tone: 'good' }
    case 'SHORT':
      return { text: `Short ${formatMinutes(-day.diffMinutes)}`, tone: 'bad' }
    case 'PENDING':
      return { text: 'Pending', tone: 'warn' }
    case 'IN_PROGRESS':
      return { text: 'In progress', tone: 'warn' }
    case 'NO_CHECKOUT':
      return { text: 'No check-out', tone: 'warn' }
    case 'ABSENT':
      return { text: 'Absent', tone: 'bad' }
    case 'DAY_OFF':
      return { text: 'Day off', tone: 'muted' }
    case 'NOT_STARTED':
      return { text: 'Not started', tone: 'muted' }
    default:
      return { text: 'Upcoming', tone: 'muted' }
  }
}

function WeekSummary({ refreshKey, todayMinutes }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const week = await getWeekRequest()
        if (!cancelled) {
          setData(week)
          setError('')
        }
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  if (error) return <p className={styles.error}>{error}</p>
  if (!data) return <p className={styles.note}>Loading...</p>

  // Today's row follows the live timer while the person is working
  const days = data.days.map((day) =>
    day.isToday && day.result === 'IN_PROGRESS' && todayMinutes != null
      ? { ...day, countedMinutes: todayMinutes }
      : day
  )

  const total = days.reduce((sum, day) => sum + (day.countedMinutes || 0), 0)
  const percent =
    data.targetMinutes > 0
      ? Math.min(100, Math.round((total / data.targetMinutes) * 100))
      : 0

  return (
    <div>
      <div className={styles.top}>
        <div className={styles.ring} style={{ '--p': percent }}>
          <div className={styles.ringInner}>{percent}%</div>
        </div>
        <div>
          <div className={styles.big}>{formatMinutes(total)}</div>
          <div className={styles.sub}>of {formatMinutes(data.targetMinutes)} this week</div>
        </div>
      </div>

      <ul className={styles.list}>
        {days.map((day) => {
          const tag = getTag(day)
          const fill =
            day.countedMinutes && data.requiredMinutes > 0
              ? Math.min(100, (day.countedMinutes / data.requiredMinutes) * 100)
              : 0

          return (
            <li
              key={day.date}
              className={day.isToday ? `${styles.row} ${styles.today}` : styles.row}
            >
              <div className={styles.rowTop}>
                <span className={styles.day}>
                  <strong>{dayName(day.date)}</strong>
                  <span className={styles.date}>{dayDate(day.date)}</span>
                  {day.isToday && <em className={styles.badge}>Today</em>}
                </span>
                <span className={`${styles.tag} ${styles[tag.tone]}`}>{tag.text}</span>
              </div>

              <div className={styles.barLine}>
                <div className={styles.track}>
                  <div
                    className={`${styles.fill} ${styles['fill_' + tag.tone]}`}
                    style={{ width: `${fill}%` }}
                  />
                </div>
                <span className={styles.time}>
                  {day.countedMinutes === null ? '--' : formatMinutes(day.countedMinutes)}
                </span>
              </div>
            </li>
          )
        })}
      </ul>

      <div className={styles.tiles}>
        <div className={styles.tile}>
          <span>Low work</span>
          <strong className={data.shortMinutes > 0 ? styles.badText : ''}>
            {formatMinutes(data.shortMinutes)}
          </strong>
        </div>
        <div className={styles.tile}>
          <span>Overtime</span>
          <strong className={data.overtimeMinutes > 0 ? styles.goodText : ''}>
            {formatMinutes(data.overtimeMinutes)}
          </strong>
        </div>
        <div className={styles.tile}>
          <span>Absent</span>
          <strong className={data.absentDays > 0 ? styles.badText : ''}>
            {data.absentDays}
          </strong>
        </div>
      </div>

      {data.coveredMinutes > 0 && (
        <p className={styles.covered}>
          {formatMinutes(data.coveredMinutes)} of missing time was covered by
          extra days.
        </p>
      )}
    </div>
  )
}

export default WeekSummary
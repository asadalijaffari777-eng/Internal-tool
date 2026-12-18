import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import styles from './EmployeeDashboard.module.css'
import WeekSummary from '../../components/weekSummary/WeekSummary'
import {
  getTodayRequest,
  getSettingsRequest,
  checkInRequest,
  checkOutRequest,
  startBreakRequest,
  endBreakRequest,
  resumeRequest
} from '../../services/api'

const statusText = {
  NOT_CHECKED_IN: 'Not checked in',
  WORKING: 'Working',
  ON_BREAK: 'On break',
  CHECKED_OUT: 'Checked out'
}

const hintText = {
  NOT_CHECKED_IN: 'Press Check in when you start work. Your timer starts at 00:00:00.',
  WORKING: 'Your timer is running. Take a break any time, or check out when you finish.',
  ON_BREAK: 'You are on break and your work timer is paused. Press End break when you are back.'
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const pad = (n) => String(n).padStart(2, '0')
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

function formatMinutes(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

// Time inside a list of periods. An open period counts up to "now"
function sumPeriods(periods, now) {
  return periods.reduce((sum, item) => {
    const start = new Date(item.startAt).getTime()
    const end = item.endAt ? new Date(item.endAt).getTime() : now
    return sum + Math.max(0, end - start)
  }, 0)
}

function getAwayMs(attendance, now) {
  if (!attendance) return 0
  return sumPeriods(
    attendance.breaks.filter((item) => item.kind === 'AWAY'),
    now
  )
}

// Only real breaks, not time away between sessions
function getRealBreakMs(attendance, now) {
  if (!attendance) return 0
  return sumPeriods(
    attendance.breaks.filter((item) => item.kind !== 'AWAY'),
    now
  )
}

// Pure work time: this is what the big timer shows (pauses during breaks)
function getWorkedMs(attendance, now) {
  if (!attendance) return 0

  const start = new Date(attendance.checkInAt).getTime()
  const end = attendance.checkOutAt
    ? new Date(attendance.checkOutAt).getTime()
    : now

  return Math.max(
    0,
    end - start - getAwayMs(attendance, end) - getRealBreakMs(attendance, end)
  )
}

// Time that counts toward the daily target: work + breaks up to the paid limit
function getCountedMs(attendance, now, paidBreakMinutes) {
  if (!attendance) return 0

  const start = new Date(attendance.checkInAt).getTime()
  const end = attendance.checkOutAt
    ? new Date(attendance.checkOutAt).getTime()
    : now

  const unpaid = Math.max(
    0,
    getRealBreakMs(attendance, end) - paidBreakMinutes * 60000
  )

  return Math.max(0, end - start - getAwayMs(attendance, end) - unpaid)
}

// Length of the break that is happening right now
function getCurrentBreakMs(attendance, now) {
  if (!attendance) return 0

  const open = attendance.breaks.find((item) => !item.endAt)
  if (!open) return 0

  return Math.max(0, now - new Date(open.startAt).getTime())
}

function buildTimeline(attendance, now) {
  if (!attendance) return []

  const rows = [
    { label: 'Checked in', value: formatTime(attendance.checkInAt) }
  ]

  const realBreaks = attendance.breaks.filter((item) => item.kind !== 'AWAY')
  let breakNumber = 0

  attendance.breaks.forEach((item) => {
    const range = item.endAt
      ? `${formatTime(item.startAt)} to ${formatTime(item.endAt)}`
      : `${formatTime(item.startAt)} to now`

    if (item.kind === 'AWAY') {
      rows.push({ label: 'Away (checked out)', value: range, muted: true })
    } else {
      breakNumber += 1
      rows.push({
        label: realBreaks.length > 1 ? `Break ${breakNumber}` : 'Break',
        value: range
      })
    }
  })

  if (realBreaks.length > 0) {
    rows.push({
      label: 'Total break',
      value: formatDuration(getRealBreakMs(attendance, now)),
      muted: true
    })
  }

  rows.push(
    attendance.checkOutAt
      ? { label: 'Checked out', value: formatTime(attendance.checkOutAt) }
      : { label: 'Check out', value: 'Not yet', pending: true }
  )

  return rows
}

function EmployeeDashboard() {
  const context = useOutletContext()
  const user = context?.user

  const [status, setStatus] = useState('')
  const [attendance, setAttendance] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now())
  const [confirmingCheckout, setConfirmingCheckout] = useState(false)
  const [requiredMinutes, setRequiredMinutes] = useState(480)
  const [paidBreakMinutes, setPaidBreakMinutes] = useState(60)

  useEffect(() => {
    async function load() {
      try {
        const [data, settings] = await Promise.all([
          getTodayRequest(),
          getSettingsRequest().catch(() => ({
            requiredMinutes: 480,
            paidBreakMinutes: 60
          }))
        ])
        setRequiredMinutes(settings.requiredMinutes)
        setPaidBreakMinutes(settings.paidBreakMinutes ?? 60)
        setStatus(data.status)
        setAttendance(data.attendance)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // Clock ticks every second while working or on break
  useEffect(() => {
    setNow(Date.now())
    if (status !== 'WORKING' && status !== 'ON_BREAK') return

    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [status])

  async function runAction(action) {
    setError('')
    setConfirmingCheckout(false)
    setBusy(true)

    try {
      const data = await action()
      setStatus(data.status)
      setAttendance(data.attendance)
      setNow(Date.now())
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <p className={styles.note}>Loading...</p>
  }

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  })

  const firstName = user?.name ? user.name.split(' ')[0] : ''
  const timeline = buildTimeline(attendance, now)

  // The big timer shows pure work time
  const workedMs = getWorkedMs(attendance, now)

  // The target uses work time + paid break time
  const countedMs = getCountedMs(attendance, now, paidBreakMinutes)
  const requiredMs = requiredMinutes * 60000
  const remainingMinutes = Math.ceil((requiredMs - countedMs) / 60000)
  const isShort = remainingMinutes > 0
  const overtimeMinutes = Math.max(0, -remainingMinutes)

  // Same rounding as the server, so both agree
  const canResume =
    status === 'CHECKED_OUT' &&
    Math.round(countedMs / 60000) < requiredMinutes

  const breakRule = `Breaks count toward your ${formatMinutes(requiredMinutes)}, up to ${formatMinutes(paidBreakMinutes)} a day.`

  let timerNote = 'Starts when you check in'
  if (status === 'WORKING') {
    timerNote = `Worked today, since ${formatTime(attendance.checkInAt)}`
  } else if (status === 'ON_BREAK') {
    timerNote = 'Paused while you are on break'
  } else if (status === 'CHECKED_OUT') {
    timerNote = canResume ? 'Worked so far today' : 'Total worked today'
  }

  let hint = hintText[status]
  if (status === 'WORKING' || status === 'ON_BREAK') {
    hint = `${hint} ${breakRule}`
  }
  if (status === 'CHECKED_OUT') {
    hint = canResume
      ? 'You can come back later today and press Resume work. The time you are away is not counted.'
      : 'Your day is complete. See you tomorrow.'
  }

  const timerClass = [
    styles.timer,
    status === 'NOT_CHECKED_IN' ? styles.timerIdle : '',
    status === 'ON_BREAK' ? styles.timerPaused : ''
  ].join(' ')

  return (
    <div className={styles.page}>
      <header>
        <h1 className={styles.title}>
          {getGreeting()}
          {firstName && `, ${firstName}`}
        </h1>
        <div className={styles.date}>{today}</div>
      </header>

      <section className={styles.card}>
        <div className={styles.timerRow}>
          <div>
            <span className={`${styles.pill} ${styles[status]}`}>
              {statusText[status]}
            </span>
            <div className={timerClass}>{formatDuration(workedMs)}</div>
            <div className={styles.note}>{timerNote}</div>
          </div>

          <div className={styles.actions}>
            {status === 'NOT_CHECKED_IN' && (
              <button
                className={styles.primary}
                disabled={busy}
                onClick={() => runAction(checkInRequest)}
              >
                Check in
              </button>
            )}

            {status === 'WORKING' && !confirmingCheckout && (
              <>
                <button
                  className={styles.secondary}
                  disabled={busy}
                  onClick={() => runAction(startBreakRequest)}
                >
                  Start break
                </button>
                <button
                  className={styles.danger}
                  disabled={busy}
                  onClick={() => setConfirmingCheckout(true)}
                >
                  Check out
                </button>
              </>
            )}

            {status === 'ON_BREAK' && (
              <button
                className={styles.primary}
                disabled={busy}
                onClick={() => runAction(endBreakRequest)}
              >
                End break
              </button>
            )}

            {canResume && (
              <button
                className={styles.primary}
                disabled={busy}
                onClick={() => runAction(resumeRequest)}
              >
                Resume work
              </button>
            )}
          </div>
        </div>

        {/* Live progress toward the daily target */}
        {(status === 'WORKING' || status === 'ON_BREAK') && (
          <div className={isShort ? styles.target : styles.targetDone}>
            {isShort
              ? `${formatMinutes(remainingMinutes)} remaining to complete ${formatMinutes(requiredMinutes)}`
              : `Target of ${formatMinutes(requiredMinutes)} reached. Overtime: ${formatMinutes(overtimeMinutes)}`}
          </div>
        )}

        {/* Result after check-out */}
        {status === 'CHECKED_OUT' && (
          <div className={canResume ? styles.lowWork : styles.targetDone}>
            {canResume
              ? `${formatMinutes(remainingMinutes)} remaining of ${formatMinutes(requiredMinutes)}. If you do not come back, this day is saved as low work in your history.`
              : overtimeMinutes > 0
                ? `Overtime today: ${formatMinutes(overtimeMinutes)} extra. This is saved in your history.`
                : `You completed your ${formatMinutes(requiredMinutes)}. Well done.`}
          </div>
        )}

        {/* Break timer, only while on break */}
        {status === 'ON_BREAK' && (
          <div className={styles.breakBox}>
            <span>Break time</span>
            <strong>{formatDuration(getCurrentBreakMs(attendance, now))}</strong>
          </div>
        )}

        {/* Check-out confirmation, so nobody ends the day by accident */}
        {status === 'WORKING' && confirmingCheckout && (
          <div className={styles.confirm}>
            <p className={styles.confirmText}>
              {isShort
                ? `${formatMinutes(Math.floor(countedMs / 60000))} counted so far. You are ${formatMinutes(remainingMinutes)} short of ${formatMinutes(requiredMinutes)}. You can resume later today, but if you do not, it is recorded as low work and may affect your salary. Check out now?`
                : 'End your day now? You have completed your hours.'}
            </p>
            <div className={styles.actions}>
              <button
                className={styles.dangerSolid}
                disabled={busy}
                onClick={() => runAction(checkOutRequest)}
              >
                Yes, check out
              </button>
              <button
                className={styles.secondary}
                disabled={busy}
                onClick={() => setConfirmingCheckout(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <p className={styles.hint}>{hint}</p>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </section>

      <div className={styles.grid}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Today's timeline</h2>

          {timeline.length === 0 ? (
            <p className={styles.note}>Nothing yet. Check in to start.</p>
          ) : (
            <ul className={styles.list}>
              {timeline.map((row, index) => (
                <li key={index} className={styles.row}>
                  <span className={row.pending || row.muted ? styles.pending : ''}>
                    {row.label}
                  </span>
                  <span
                    className={
                      row.pending || row.muted ? styles.pending : styles.value
                    }
                  >
                    {row.value}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>This week</h2>
          <WeekSummary
            refreshKey={attendance}
            todayMinutes={Math.floor(countedMs / 60000)}
          />
        </section>
      </div>
    </div>
  )
}

export default EmployeeDashboard
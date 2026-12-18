import prisma from '../lib/prisma.js'

// Today's calendar date (no time), as the server's clock sees it.
// A date column keeps only the day, so we build it from year, month and day.
function todayDate() {
  const now = new Date()
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
}

// Finds this person's attendance record for today (or null), with its breaks
function findToday(userId) {
  return prisma.attendance.findUnique({
    where: { userId_workDate: { userId: userId, workDate: todayDate() } },
    include: { breaks: true }
  })
}

// Works out where the person is in their day
function getStatus(record) {
  if (!record) return 'NOT_CHECKED_IN'
  if (record.checkOutAt) return 'CHECKED_OUT'

  const onBreak = record.breaks.some((item) => item.endAt === null)
  return onBreak ? 'ON_BREAK' : 'WORKING'
}

// Sends back today's record and status, so the screen always gets the full picture
async function sendToday(res, userId, message, code = 200) {
  const record = await findToday(userId)

  res.status(code).json({
    message: message,
    status: getStatus(record),
    attendance: record
  })
}

export async function getToday(req, res) {
  try {
    await sendToday(res, req.user.id, 'OK')
  } catch (err) {
    console.log('Get today error:', err)
    res.status(500).json({ message: 'Could not load attendance' })
  }
}

export async function checkIn(req, res) {
  try {
    const existing = await findToday(req.user.id)

    if (existing) {
      return res.status(409).json({ message: 'You already checked in today' })
    }

    await prisma.attendance.create({
      data: {
        userId: req.user.id,
        workDate: todayDate(),
        checkInAt: new Date()
      }
    })

    await sendToday(res, req.user.id, 'Checked in', 201)
  } catch (err) {
    // Two quick clicks can both pass the check above. The database rule catches the second one.
    if (err.code === 'P2002') {
      return res.status(409).json({ message: 'You already checked in today' })
    }

    console.log('Check-in error:', err)
    res.status(500).json({ message: 'Check-in failed' })
  }
}

export async function checkOut(req, res) {
  try {
    const record = await findToday(req.user.id)

    if (!record) {
      return res.status(400).json({ message: 'You have not checked in today' })
    }

    if (record.checkOutAt) {
      return res.status(409).json({ message: 'You already checked out today' })
    }

    if (record.breaks.some((item) => item.endAt === null)) {
      return res.status(400).json({ message: 'End your break before checking out' })
    }

    await prisma.attendance.update({
      where: { id: record.id },
      data: { checkOutAt: new Date() }
    })

    await sendToday(res, req.user.id, 'Checked out')
  } catch (err) {
    console.log('Check-out error:', err)
    res.status(500).json({ message: 'Check-out failed' })
  }
}

export async function startBreak(req, res) {
  try {
    const record = await findToday(req.user.id)

    if (!record) {
      return res.status(400).json({ message: 'Check in first' })
    }

    if (record.checkOutAt) {
      return res.status(400).json({ message: 'You already checked out today' })
    }

    if (record.breaks.some((item) => item.endAt === null)) {
      return res.status(409).json({ message: 'You are already on a break' })
    }

    await prisma.breakPeriod.create({
      data: {
        attendanceId: record.id,
        startAt: new Date()
      }
    })

    await sendToday(res, req.user.id, 'Break started', 201)
  } catch (err) {
    console.log('Start break error:', err)
    res.status(500).json({ message: 'Could not start break' })
  }
}

export async function endBreak(req, res) {
  try {
    const record = await findToday(req.user.id)

    if (!record) {
      return res.status(400).json({ message: 'You have not checked in today' })
    }

    const openBreak = record.breaks.find((item) => item.endAt === null)

    if (!openBreak) {
      return res.status(400).json({ message: 'You are not on a break' })
    }

    await prisma.breakPeriod.update({
      where: { id: openBreak.id },
      data: { endAt: new Date() }
    })

    await sendToday(res, req.user.id, 'Break ended')
  } catch (err) {
    console.log('End break error:', err)
    res.status(500).json({ message: 'Could not end break' })
  }
}
function getRequiredMinutes() {
  return Number(process.env.REQUIRED_WORK_HOURS || 8) * 60
}

function getPaidBreakMinutes() {
  return Number(process.env.PAID_BREAK_MINUTES ?? 60)
}

// Minutes that count toward the daily target:
// check-in to check-out, minus time away, minus breaks beyond the paid limit
function workedMinutes(record) {
  const total = record.checkOutAt - record.checkInAt

  let away = 0
  let breaks = 0
  record.breaks.forEach((item) => {
    if (!item.endAt) return
    const length = item.endAt - item.startAt
    if (item.kind === 'AWAY') away += length
    else breaks += length
  })

  const unpaid = Math.max(0, breaks - getPaidBreakMinutes() * 60000)
  return Math.max(0, Math.round((total - away - unpaid) / 60000))
}

export async function getSettings(req, res) {
  res.json({
    requiredMinutes: getRequiredMinutes(),
    paidBreakMinutes: getPaidBreakMinutes()
  })
}

export async function getHistory(req, res) {
  try {
    const now = new Date()
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const month = req.query.month || defaultMonth
    const [year, mon] = month.split('-').map(Number)

    if (!year || !mon || mon < 1 || mon > 12) {
      return res.status(400).json({ message: 'Month must look like 2026-12' })
    }

    const from = new Date(Date.UTC(year, mon - 1, 1))
    const to = new Date(Date.UTC(year, mon, 1))
    const required = getRequiredMinutes()
    const today = todayDate().getTime()

    const records = await prisma.attendance.findMany({
      where: {
        userId: req.user.id,
        workDate: { gte: from, lt: to }
      },
      include: { breaks: true },
      orderBy: { workDate: 'desc' }
    })

    let totalShort = 0
    let totalOvertime = 0
    let totalWorked = 0

    const days = records.map((record) => {
      const isToday = record.workDate.getTime() === today

      // Still working today, so not judged yet
      if (!record.checkOutAt && isToday) {
        return {
          date: record.workDate,
          checkInAt: record.checkInAt,
          checkOutAt: null,
          workedMinutes: null,
          diffMinutes: 0,
          result: 'IN_PROGRESS'
        }
      }

      // Past day with no check-out: the hours are unknown, so nothing is guessed
      if (!record.checkOutAt) {
        return {
          date: record.workDate,
          checkInAt: record.checkInAt,
          checkOutAt: null,
          workedMinutes: null,
          diffMinutes: 0,
          result: 'NO_CHECKOUT'
        }
      }

      const worked = workedMinutes(record)
      const diff = worked - required
      totalWorked += worked

      // Checked out short, but today is not over: the person can still resume
      if (diff < 0 && isToday) {
        return {
          date: record.workDate,
          checkInAt: record.checkInAt,
          checkOutAt: record.checkOutAt,
          workedMinutes: worked,
          diffMinutes: diff,
          result: 'PENDING'
        }
      }

      let result = 'FULL'
      if (diff < 0) {
        result = 'SHORT'
        totalShort += -diff
      } else if (diff > 0) {
        result = 'OVERTIME'
        totalOvertime += diff
      }

      return {
        date: record.workDate,
        checkInAt: record.checkInAt,
        checkOutAt: record.checkOutAt,
        workedMinutes: worked,
        diffMinutes: diff,
        result
      }
    })

    res.json({
      month,
      requiredMinutes: required,
      summary: {
        daysWorked: days.filter((d) => d.result !== 'IN_PROGRESS').length,
        totalWorkedMinutes: totalWorked,
        totalShortMinutes: totalShort,
        totalOvertimeMinutes: totalOvertime
      },
      days
    })
  } catch (error) {
    console.error('getHistory error:', error)
    res.status(500).json({ message: 'Could not load history' })
  }
}
export async function resumeWork(req, res) {
  try {
    const record = await prisma.attendance.findUnique({
      where: {
        userId_workDate: { userId: req.user.id, workDate: todayDate() }
      },
      include: { breaks: { orderBy: { startAt: 'asc' } } }
    })

    if (!record) {
      return res.status(400).json({ message: 'You have not checked in today' })
    }

    if (!record.checkOutAt) {
      return res.status(409).json({ message: 'You are already working' })
    }

    const required = getRequiredMinutes()
    if (workedMinutes(record) >= required) {
      return res.status(409).json({
        message: 'You already completed your hours today'
      })
    }

    const now = new Date()

    // The time between check-out and now is "away", not work
    const [, updated] = await prisma.$transaction([
      prisma.breakPeriod.create({
        data: {
          attendanceId: record.id,
          startAt: record.checkOutAt,
          endAt: now,
          kind: 'AWAY'
        }
      }),
      prisma.attendance.update({
        where: { id: record.id },
        data: { checkOutAt: null },
        include: { breaks: { orderBy: { startAt: 'asc' } } }
      })
    ])

    res.json({ status: 'WORKING', attendance: updated })
  } catch (error) {
    console.error('resumeWork error:', error)
    res.status(500).json({ message: 'Could not resume work' })
  }
}
const DAY_MS = 86400000

function getWorkDays() {
  return (process.env.WORK_DAYS || '1,2,3,4,5').split(',').map(Number)
}

function isLate(checkInAt) {
  const [h, m] = (process.env.LATE_AFTER || '09:15').split(':').map(Number)
  const minutes = checkInAt.getHours() * 60 + checkInAt.getMinutes()
  return minutes > h * 60 + m
}

function parseDay(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || '')
  if (!match) return null
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
}

function hhmm(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function timeText(date) {
  if (!date) return '--'
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

// Worked and break minutes for one record. An open period counts up to "now".
function summarize(record, now) {
  const end = record.checkOutAt || now
  const length = (item) => Math.max(0, (item.endAt || end) - item.startAt)

  const away = record.breaks
    .filter((item) => item.kind === 'AWAY')
    .reduce((sum, item) => sum + length(item), 0)
  const breakOnly = record.breaks
    .filter((item) => item.kind !== 'AWAY')
    .reduce((sum, item) => sum + length(item), 0)

  const unpaid = Math.max(0, breakOnly - getPaidBreakMinutes() * 60000)
  const present = end - record.checkInAt - away

  return {
    workedMinutes: Math.max(0, Math.round((present - breakOnly) / 60000)),
    breakMinutes: Math.round(breakOnly / 60000),
    countedMinutes: Math.max(0, Math.round((present - unpaid) / 60000))
  }
}

export async function getAdminDay(req, res) {
  try {
    const today = todayDate()
    const day = req.query.date ? parseDay(req.query.date) : today

    if (!day) {
      return res.status(400).json({ message: 'Date must look like 2026-12-15' })
    }

    const now = new Date()
    const isToday = day.getTime() === today.getTime()
    const isFuture = day.getTime() > today.getTime()
    const dayOff = !getWorkDays().includes(day.getUTCDay())
    const dateText = day.toISOString().slice(0, 10)

    const records = await prisma.attendance.findMany({
      where: { workDate: day },
      include: { breaks: true }
    })

    // Active employees, plus anyone inactive who still has a record that day
    const employees = await prisma.user.findMany({
      where: {
        role: 'EMPLOYEE',
        OR: [
          { isActive: true },
          { id: { in: records.map((r) => r.userId) } }
        ]
      },
      orderBy: { name: 'asc' }
    })

    const byUser = new Map(records.map((r) => [r.userId, r]))
    const counts = { present: 0, onBreak: 0, late: 0, absent: 0 }

    const rows = employees.map((user) => {
      const record = byUser.get(user.id)

      if (!record) {
        let status = 'Absent'
        if (isFuture) status = 'Upcoming'
        else if (dayOff) status = 'Day off'
        else counts.absent += 1

        return {
          id: user.id, date: dateText, name: user.name,
          checkIn: '--', checkOut: '--', breakTime: '--', workedTime: '--',
          status, late: false
        }
      }

      const late = isLate(record.checkInAt)
      const open = !record.checkOutAt
      const known = !open || isToday
      const info = summarize(record, now)

      let state = 'Checked out'
      if (open && !isToday) {
        state = 'No check-out'
      } else if (open) {
        const onBreak = record.breaks.some((b) => b.kind !== 'AWAY' && !b.endAt)
        state = onBreak ? 'On break' : 'Working'
      }

      counts.present += 1
      if (late) counts.late += 1
      if (state === 'On break') counts.onBreak += 1

      return {
        id: user.id,
        date: dateText,
        name: user.name,
        checkIn: timeText(record.checkInAt),
        checkOut: timeText(record.checkOutAt),
        breakTime: known ? hhmm(info.breakMinutes) : '--',
        workedTime: known ? hhmm(info.workedMinutes) : '--',
        status: late ? 'Late' : state,
        late
      }
    })

    res.json({
      date: dateText,
      stats: [
        { id: 1, label: 'Present', value: counts.present },
        { id: 2, label: 'On break', value: counts.onBreak },
        { id: 3, label: 'Late', value: counts.late },
        { id: 4, label: 'Absent', value: counts.absent }
      ],
      rows
    })
  } catch (error) {
    console.error('getAdminDay error:', error)
    res.status(500).json({ message: 'Could not load attendance' })
  }
}

export async function getAdminReport(req, res) {
  try {
    const period = req.query.period === 'month' ? 'month' : 'week'
    const now = new Date()
    const today = todayDate()

    // Week = Monday until today. Month = the 1st until today.
    const start =
      period === 'month'
        ? new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))
        : new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY_MS)

    // Working days before today. Today is not judged yet.
    const workDays = getWorkDays()
    const pastWorkDays = []
    for (let t = start.getTime(); t < today.getTime(); t += DAY_MS) {
      if (workDays.includes(new Date(t).getUTCDay())) pastWorkDays.push(t)
    }

    const records = await prisma.attendance.findMany({
      where: { workDate: { gte: start, lte: today } },
      include: { breaks: true }
    })

    const employees = await prisma.user.findMany({
      where: {
        role: 'EMPLOYEE',
        OR: [
          { isActive: true },
          { id: { in: records.map((r) => r.userId) } }
        ]
      },
      orderBy: { name: 'asc' }
    })

    let totalMinutes = 0
    let totalDays = 0
    let totalLate = 0
    let totalAbsent = 0

    const rows = employees.map((user) => {
      const mine = records.filter((r) => r.userId === user.id)
      const presentDates = new Set(mine.map((r) => r.workDate.getTime()))

      let minutes = 0
      let late = 0

      mine.forEach((r) => {
        if (isLate(r.checkInAt)) late += 1
        const isTodayRecord = r.workDate.getTime() === today.getTime()
        // A past day with no check-out has no known worked time
        if (r.checkOutAt || isTodayRecord) {
          minutes += summarize(r, now).countedMinutes
        }
      })

      // Inactive people are not marked absent for days after they left
      const absent = user.isActive
        ? pastWorkDays.filter((t) => !presentDates.has(t)).length
        : 0

      totalMinutes += minutes
      totalDays += mine.length
      totalLate += late
      totalAbsent += absent

      return {
        id: user.id,
        name: user.name,
        daysPresent: mine.length,
        hours: Math.round(minutes / 6) / 10,
        late,
        absent
      }
    })

    const totalHours = totalMinutes / 60
    const average = totalDays > 0 ? totalHours / totalDays : 0

    res.json({
      period,
      from: start.toISOString().slice(0, 10),
      to: today.toISOString().slice(0, 10),
      stats: [
        { id: 1, label: 'Total hours', value: `${Math.round(totalHours)}h` },
        { id: 2, label: 'Average per day', value: `${average.toFixed(1)}h` },
        { id: 3, label: 'Late arrivals', value: totalLate },
        { id: 4, label: 'Absences', value: totalAbsent }
      ],
      rows
    })
  } catch (error) {
    console.error('getAdminReport error:', error)
    res.status(500).json({ message: 'Could not load report' })
  }
}
export async function getWeek(req, res) {
  try {
    const now = new Date()
    const today = todayDate().getTime()
    const required = getRequiredMinutes()
    const workDays = getWorkDays()

    // Monday of this week
    const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY_MS

    const records = await prisma.attendance.findMany({
      where: {
        userId: req.user.id,
        workDate: {
          gte: new Date(monday),
          lt: new Date(monday + 7 * DAY_MS)
        }
      },
      include: { breaks: true }
    })

    const byDate = new Map(records.map((r) => [r.workDate.getTime(), r]))

    let targetMinutes = 0
    let shortMinutes = 0
    let overtimeMinutes = 0
    let extraMinutes = 0 // time worked on days off
    let absentDays = 0

    const days = []

    for (let i = 0; i < 7; i++) {
      const t = monday + i * DAY_MS
      const date = new Date(t)
      const isWorkDay = workDays.includes(date.getUTCDay())
      const isToday = t === today
      const record = byDate.get(t)

      if (isWorkDay) targetMinutes += required

      let result
      let counted = null
      let diff = 0

      if (!record) {
        if (t > today) result = 'UPCOMING'
        else if (!isWorkDay) result = 'DAY_OFF'
        else if (isToday) result = 'NOT_STARTED'
        else {
          result = 'ABSENT'
          absentDays += 1
        }
      } else if (!record.checkOutAt && !isToday) {
        // Past day with no check-out: hours unknown, nothing is guessed
        result = 'NO_CHECKOUT'
      } else {
        counted = summarize(record, now).countedMinutes
        diff = counted - required

        if (!record.checkOutAt) {
          result = 'IN_PROGRESS'
        } else if (!isWorkDay) {
          // Decided after the loop: it covers missing time first
          result = 'EXTRA'
          diff = counted
          extraMinutes += counted
        } else if (diff < 0 && isToday) {
          result = 'PENDING'
        } else if (diff < 0) {
          result = 'SHORT'
          shortMinutes += -diff
        } else if (diff > 0) {
          result = 'OVERTIME'
          overtimeMinutes += diff
        } else {
          result = 'FULL'
        }
      }

      days.push({
        date: date.toISOString().slice(0, 10),
        isToday,
        countedMinutes: counted,
        diffMinutes: diff,
        coveredMinutes: 0,
        result
      })
    }

    // Missing time this week: short days plus a full target for each absent day
    const missing = shortMinutes + absentDays * required
    const coveredTotal = Math.min(extraMinutes, missing)

    // Day-off work covers the missing time first, the rest is overtime
    let left = coveredTotal
    days.forEach((day) => {
      if (day.result !== 'EXTRA') return

      const cover = Math.min(day.countedMinutes, left)
      left -= cover

      const over = day.countedMinutes - cover
      day.coveredMinutes = cover
      day.diffMinutes = over
      day.result = over > 0 ? 'OVERTIME' : 'MAKEUP'
      overtimeMinutes += over
    })

    res.json({
      requiredMinutes: required,
      targetMinutes,
      shortMinutes: missing - coveredTotal, // low work still not covered
      coveredMinutes: coveredTotal,
      overtimeMinutes,
      absentDays,
      days
    })
  } catch (error) {
    console.error('getWeek error:', error)
    res.status(500).json({ message: 'Could not load this week' })
  }
}
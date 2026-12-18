// Temporary fake data. Later, this will come from the backend.

export const stats = [
  { id: 1, label: 'Present', value: 38 },
  { id: 2, label: 'On break', value: 4 },
  { id: 3, label: 'Late', value: 5 },
  { id: 4, label: 'Absent', value: 3 }
]

// Attendance records for two different days
export const attendanceHistory = [
  // 14 December (today)
  { id: 1, date: '2026-12-14', name: 'Sara Khan', checkIn: '09:02', checkOut: '--', breakTime: '00:25', workedTime: '03:41', status: 'Working' },
  { id: 2, date: '2026-12-14', name: 'Usman Ali', checkIn: '08:55', checkOut: '--', breakTime: '00:40', workedTime: '03:15', status: 'On break' },
  { id: 3, date: '2026-12-14', name: 'Ayesha Noor', checkIn: '09:20', checkOut: '--', breakTime: '00:00', workedTime: '02:50', status: 'Late' },
  { id: 4, date: '2026-12-14', name: 'Bilal Ahmed', checkIn: '08:48', checkOut: '17:05', breakTime: '01:00', workedTime: '07:17', status: 'Checked out' },
  { id: 5, date: '2026-12-14', name: 'Hira Malik', checkIn: '--', checkOut: '--', breakTime: '--', workedTime: '--', status: 'Absent' },

  // 11 December
  { id: 6, date: '2026-12-11', name: 'Sara Khan', checkIn: '09:00', checkOut: '17:30', breakTime: '00:45', workedTime: '07:45', status: 'Checked out' },
  { id: 7, date: '2026-12-11', name: 'Usman Ali', checkIn: '08:50', checkOut: '17:10', breakTime: '01:00', workedTime: '07:20', status: 'Checked out' },
  { id: 8, date: '2026-12-11', name: 'Ayesha Noor', checkIn: '09:25', checkOut: '17:40', breakTime: '00:50', workedTime: '07:25', status: 'Late' },
  { id: 9, date: '2026-12-11', name: 'Bilal Ahmed', checkIn: '08:45', checkOut: '17:00', breakTime: '01:00', workedTime: '07:15', status: 'Checked out' },
  { id: 10, date: '2026-12-11', name: 'Hira Malik', checkIn: '09:05', checkOut: '17:20', breakTime: '00:40', workedTime: '07:35', status: 'Checked out' }
]

// The dashboard only needs today's records
export const attendance = attendanceHistory.filter((row) => row.date === '2026-12-14')

// Totals for the Reports page, for two periods
export const reports = {
  week: {
    stats: [
      { id: 1, label: 'Total hours', value: '163h' },
      { id: 2, label: 'Average per day', value: '7.4h' },
      { id: 3, label: 'Late arrivals', value: 5 },
      { id: 4, label: 'Absences', value: 3 }
    ],
    rows: [
      { id: 1, name: 'Sara Khan', daysPresent: 5, hours: 38.5, late: 0, absent: 0 },
      { id: 2, name: 'Usman Ali', daysPresent: 5, hours: 36, late: 1, absent: 0 },
      { id: 3, name: 'Ayesha Noor', daysPresent: 4, hours: 29.5, late: 3, absent: 1 },
      { id: 4, name: 'Bilal Ahmed', daysPresent: 5, hours: 37, late: 0, absent: 0 },
      { id: 5, name: 'Hira Malik', daysPresent: 3, hours: 22, late: 1, absent: 2 }
    ]
  },
  month: {
    stats: [
      { id: 1, label: 'Total hours', value: '338h' },
      { id: 2, label: 'Average per day', value: '7.5h' },
      { id: 3, label: 'Late arrivals', value: 10 },
      { id: 4, label: 'Absences', value: 5 }
    ],
    rows: [
      { id: 1, name: 'Sara Khan', daysPresent: 10, hours: 77.5, late: 1, absent: 0 },
      { id: 2, name: 'Usman Ali', daysPresent: 10, hours: 74, late: 2, absent: 0 },
      { id: 3, name: 'Ayesha Noor', daysPresent: 8, hours: 60, late: 5, absent: 2 },
      { id: 4, name: 'Bilal Ahmed', daysPresent: 10, hours: 75.5, late: 0, absent: 0 },
      { id: 5, name: 'Hira Malik', daysPresent: 7, hours: 51, late: 2, absent: 3 }
    ]
  }
}

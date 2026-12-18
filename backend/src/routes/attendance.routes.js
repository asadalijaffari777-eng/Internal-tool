import express from 'express'
import {
  getToday,
  checkIn,
  checkOut,
  startBreak,
  endBreak,
  getSettings,
  getHistory,
  resumeWork,
  getAdminDay,
  getAdminReport,
  getWeek
} from '../controllers/attendance.controller.js'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware.js'

const router = express.Router()

// Every route in this file needs a logged-in user
router.use(requireAuth)

router.get('/today', getToday)
router.get('/settings', getSettings)
router.get('/history', getHistory)
router.post('/check-in', checkIn)
router.post('/check-out', checkOut)
router.post('/break/start', startBreak)
router.post('/break/end', endBreak)
router.post('/resume', resumeWork)
router.get('/week', getWeek)

// Admin only
router.get('/admin/day', requireAdmin, getAdminDay)
router.get('/admin/report', requireAdmin, getAdminReport)

export default router
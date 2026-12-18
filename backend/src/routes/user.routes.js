import express from 'express'
import { createUser, getUsers, setUserStatus } from '../controllers/user.controller.js'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware.js'

const router = express.Router()

// Every route in this file needs a logged-in user
router.use(requireAuth)

router.post('/', requireAdmin, createUser)
router.get('/', requireAdmin, getUsers)
router.patch('/:id/status', requireAuth, requireAdmin, setUserStatus)

export default router
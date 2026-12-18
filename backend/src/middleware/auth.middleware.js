import jwt from 'jsonwebtoken'
import prisma from '../lib/prisma.js'

export async function requireAuth(req, res, next) {
    const header = req.headers.authorization

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Please log in'
        })
    }

    const token = header.split(' ')[1]

    let payload
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
        return res.status(401).json({
            message: 'Invalid or expired token'
        })
    }

    try {
        // Check the database on every request, so a deactivated
        // account is blocked even if its token is still valid
        const user = await prisma.user.findUnique({
            where: { id: payload.userId },
            select: { id: true, role: true, isActive: true }
        })

        if (!user || !user.isActive) {
            return res.status(401).json({
                message: 'Your account is deactivated. Contact your admin.'
            })
        }

        // Role comes from the database, so a role change applies immediately
        req.user = { id: user.id, role: user.role }

        next()
    } catch (err) {
        console.error('requireAuth error:', err)
        return res.status(500).json({ message: 'Could not verify your login' })
    }
}

// Checks that the logged-in user is an admin (runs after requireAuth)
export function requireAdmin(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ message: 'Please log in' })
    }

    if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ message: 'You do not have permission' })
    }

    next()
}
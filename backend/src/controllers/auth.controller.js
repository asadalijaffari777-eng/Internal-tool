import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import prisma from '../lib/prisma.js'

export async function login(req, res) {
    try {
        const { email, password } = req.body;

        if (!email.trim() || !password) {
            return res.status(400).json({
                message: 'Email and Password are required'
            })
        }

        const user = await prisma.user.findUnique({
            where: { email: email.trim() }
        })



        if (!user || !user.isActive) {
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        const passwordMatches = await bcrypt.compare(password, user.passwordHash)

        if (!passwordMatches) {
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        if (!user.isActive) {
            return res
                .status(403)
                .json({ message: 'Your account is deactivated. Contact your admin.' })
        }

        // 5. Create the token
        const token = jwt.sign(
            { userId: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        )

        res.json({
            message: 'Login successful',
            token: token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        })


    } catch (err) {
        console.log('Login error:', err)
        res.status(500).json({ message: 'Login failed', error: err.message })
    }
}

export async function me(req, res) {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { id: true, name: true, email: true, role: true, isActive: true }
        })

        if (!user || !user.isActive) {
            return res.status(401).json({
                message: 'Account not found or switched off'
            })
        }

        res.json({ user })
    } catch (err) {
        console.log('Me error:', err)
        res.status(500).json({ message: 'Could not load user' })
    }
}
export async function changePassword(req, res) {
    try {
        const { currentPassword, newPassword } = req.body

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Fill in both passwords' })
        }

        if (newPassword.length < 8) {
            return res
                .status(400)
                .json({ message: 'New password must be at least 8 characters' })
        }

        const user = await prisma.user.findUnique({ where: { id: req.user.id } })

        const matches = await bcrypt.compare(currentPassword, user.passwordHash)
        if (!matches) {
            return res.status(400).json({ message: 'Current password is wrong' })
        }

        const passwordHash = await bcrypt.hash(newPassword, 10)
        await prisma.user.update({
            where: { id: user.id },
            data: { passwordHash }
        })

        res.json({ message: 'Password changed' })
    } catch (error) {
        console.error('changePassword error:', error)
        res.status(500).json({ message: 'Could not change password' })
    }
}
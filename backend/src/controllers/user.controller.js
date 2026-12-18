import bcrypt from 'bcrypt'
import prisma from '../lib/prisma'

export async function createUser(req, res) {
    try {
        const { name, email, password, role } = req.body || {}

        if (!name?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                message: 'name, email, and password are required'
            })
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters'
            })
        }

        if (role && role !== 'EMPLOYEE' && role !== 'ADMIN') {
            return res.status(400).json({
                message: 'Role must be ADMIN or EMPLOYEE'
            })
        }

        const passwordHash = await bcrypt.hash(password, 10)

        // 3. Save the user
        const user = await prisma.user.create({
            data: {
                name: name.trim(),
                email: email.trim(),
                passwordHash: passwordHash,
                role: role || 'EMPLOYEE'
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                createdAt: true
            }
        })

        // 4. Send back the new user (without the password)
        res.status(201).json({ message: 'User created', user })
    } catch (err) {
        if (err.code === 'P2002') {
            return res.status(409).json({
                message: 'A user with this email already exists'
            })
        }

        console.log('Create user error:', err)
        res.status(500).json({ message: 'Could not create user' })
    }

}


export async function getUsers(req, res) {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                createdAt: true
            },
            orderBy: { createdAt: 'desc' }
        })

        res.json({ users })
    } catch (err) {
        console.log('Get users error:', err)
        res.status(500).json({ message: 'Could not load users' })
    }
}
export async function setUserStatus(req, res) {
    try {
        const id = Number(req.params.id)
        const { isActive } = req.body || {}

        if (!Number.isInteger(id)) {
            return res.status(400).json({ message: 'Invalid user' })
        }

        if (typeof isActive !== 'boolean') {
            return res.status(400).json({ message: 'isActive must be true or false' })
        }

        if (id === req.user.id) {
            return res
                .status(400)
                .json({ message: 'You cannot deactivate your own account' })
        }

        const user = await prisma.user.findUnique({ where: { id } })
        if (!user) {
            return res.status(404).json({ message: 'User not found' })
        }

        const updated = await prisma.user.update({
            where: { id },
            data: { isActive },
            select: { id: true, name: true, email: true, role: true, isActive: true }
        })

        res.json(updated)
    } catch (error) {
        console.error('setUserStatus error:', error)
        res.status(500).json({ message: 'Could not update user: ' + error.message })
    }
}
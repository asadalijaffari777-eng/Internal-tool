import 'dotenv/config'
import bcrypt from 'bcrypt'
import prisma from '../src/lib/prisma.js'

async function main() {
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10)

    const admin = await prisma.user.upsert({ //upsert: if user exists, update it. If not, make it
        where: { email: process.env.ADMIN_EMAIL },
        update: { passwordHash: passwordHash },   // changed
        create: {
            name: process.env.ADMIN_NAME,
            email: process.env.ADMIN_EMAIL,
            passwordHash: passwordHash,
            role: 'ADMIN'
        }
    })
}

main()
  .catch((err) => {
    console.log('Seed failed:', err)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
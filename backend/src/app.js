import express from 'express'
import cors from 'cors'
import authRoutes from './routes/auth.routes.js'
import userRoutes from './routes/user.routes.js'
import attendanceRoutes from './routes/attendance.routes.js'

const app = express()

app.use(express.json())
app.use(cors())
app.use('/auth', authRoutes)
app.use('/users', userRoutes)

app.use('/attendance', attendanceRoutes)

app.listen(3001, ()=>{
    console.log('The server is running on port: 3001')
})
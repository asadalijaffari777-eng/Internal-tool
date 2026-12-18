import { useState } from "react"
import { loginRequest } from '../../services/api.js'
import { useNavigate } from 'react-router-dom'
import styles from './LoginPage.module.css'

function LoginPage() {
    const [user, setUser] = useState(null)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            const data = await loginRequest(email, password)
            localStorage.setItem('token', data.token)

            if (data.user.role === 'ADMIN') {
                navigate('/admin')
            } else {
                navigate('/employee')
            }
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    // Temporary screen. Later this will send the user to their dashboard.
    if (user) {
        return (
            <div className={styles.page}>
                <div className={styles.card}>
                    <h1 className={styles.title}>Welcome, {user.name}</h1>
                    <p className={styles.subtitle}>You are logged in as {user.role}</p>
                </div>
            </div>
        )
    }

    return (
        <div className={styles.page}>
            <div className={styles.card}>
                <div className={styles.brand}>Internal Tool</div>
                <h1 className={styles.title}>Welcome back</h1>
                <p className={styles.subtitle}>Sign in to continue</p>

                <form className={styles.form} onSubmit={handleSubmit}>
                    <div className={styles.field}>
                        <label className={styles.label} htmlFor="email">Email</label>
                        <input
                            id="email"
                            className={styles.input}
                            type="email"
                            placeholder="you@company.com"
                            autoComplete="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    <div className={styles.field}>
                        <label className={styles.label} htmlFor="password">Password</label>
                        <input
                            id="password"
                            className={styles.input}
                            type="password"
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    {error && <p className={styles.error} role="alert">{error}</p>}

                    <button className={styles.button} type="submit" disabled={loading}>
                        {loading ? 'Logging in...' : 'Login'}
                    </button>
                </form>
            </div>
        </div>
    )
}

export default LoginPage

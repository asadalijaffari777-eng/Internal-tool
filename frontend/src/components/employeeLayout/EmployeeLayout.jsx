import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import styles from './EmployeeLayout.module.css'
import logo from '../../assets/login.png'
import { getMeRequest } from '../../services/api'

function EmployeeLayout() {
    const navigate = useNavigate()
    const [user, setUser] = useState(null)

    useEffect(() => {
        async function loadUser() {
            try {
                const data = await getMeRequest()
                // Works whether the server returns { user: {...} } or the user directly
                setUser(data.user || data)
            } catch (err) {
                console.error(err)
            }
        }
        loadUser()
    }, [])

    function handleLogout() {
        localStorage.removeItem('token')
        navigate('/', { replace: true })
    }

    return (
        <div className={styles.layout}>
            <nav className={styles.sidebar}>
                <div className={styles.brand}>
                    <img src={logo} alt="" className={styles.logo} />
                    <span>RASTHI</span>
                </div>

                <NavLink
                    to="/employee"
                    end
                    className={({ isActive }) =>
                        isActive ? `${styles.link} ${styles.active}` : styles.link
                    }
                >
                    Dashboard
                </NavLink>

                {/* Not built yet, so they are not links */}
                <NavLink
                    to="/employee/history"
                    className={({ isActive }) =>
                        isActive ? `${styles.link} ${styles.active}` : styles.link
                    }
                >
                    My attendance
                </NavLink>
                <NavLink
                    to="/employee/profile"
                    className={({ isActive }) =>
                        isActive ? `${styles.link} ${styles.active}` : styles.link
                    }
                >
                    Profile
                </NavLink>

                <div className={styles.bottom}>
                    <div className={styles.signedIn}>
                        Signed in as {user?.name || 'Employee'}
                    </div>
                    <button className={styles.logout} onClick={handleLogout}>
                        Log out
                    </button>
                </div>
            </nav>

            <main className={styles.main}>
                <Outlet context={{ user }} />
            </main>
        </div>
    )
}

export default EmployeeLayout
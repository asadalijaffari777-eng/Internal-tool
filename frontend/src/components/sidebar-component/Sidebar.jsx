import { NavLink, useNavigate } from 'react-router-dom'
import styles from './Sidebar.module.css'
import logo from '../../assets/login.png'

const items = [
  { label: 'Dashboard', path: '/admin' },
  { label: 'Attendance', path: '/admin/attendance' },
  { label: 'Employees', path: '/admin/employees' },
  { label: 'Reports', path: '/admin/reports' }
]

function Sidebar() {
  const navigate = useNavigate()

  function handleLogout() {
    localStorage.removeItem('token')
    navigate('/', { replace: true })
  }
  return (
    <nav className={styles.sidebar}>
      <div className={styles.brand}>
        <img src={logo} alt="" className={styles.logo} />
        <span>RASTHI</span>
      </div>

      {items.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.path === '/admin'}
          className={({ isActive }) =>
            isActive ? `${styles.link} ${styles.active}` : styles.link
          }
        >
          {item.label}
        </NavLink>
      ))}

      <div className={styles.footer}>
        <div className={styles.user}>Signed in as Admin</div>
        <button className={styles.logout} onClick={handleLogout}>
          Log out
        </button>
      </div>
    </nav>
  )
}

export default Sidebar
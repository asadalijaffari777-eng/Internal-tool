import { Outlet } from 'react-router-dom'
import Sidebar from '../sidebar-component/Sidebar'
import styles from './AdminLayout.module.css'

function AdminLayout() {
  return (
    <div className={styles.layout}>
      <Sidebar />

      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout

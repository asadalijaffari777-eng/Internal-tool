import { useEffect, useState } from 'react'
import styles from './EmployeesPage.module.css'
import {
  getUsersRequest,
  getMeRequest,
  setUserStatusRequest
} from '../../services/api'
import AddUserForm from '../../components/addUserForm/AddUserForm.jsx'
import UserList from '../../components/userList/UserList.jsx'
import Modal from '../../components/modal/Modal.jsx'

function EmployeesPage() {
  const [users, setUsers] = useState([])
  const [me, setMe] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [confirmUser, setConfirmUser] = useState(null)

  useEffect(() => {
    async function loadUsers() {
      try {
        const [data, meData] = await Promise.all([
          getUsersRequest(),
          getMeRequest().catch(() => null)
        ])
        setUsers(data.users)
        setMe(meData ? meData.user || meData : null)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadUsers()
  }, [])

  function handleCreated(newUser) {
    setUsers((current) => [newUser, ...current])
    setShowForm(false)
  }

  async function changeStatus(user) {
    setActionError('')
    setBusyId(user.id)

    try {
      const updated = await setUserStatusRequest(user.id, !user.isActive)
      setUsers((current) =>
        current.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item
        )
      )
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusyId(null)
      setConfirmUser(null)
    }
  }

  const activeCount = users.filter((u) => u.isActive).length

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Employees</h1>
          <div className={styles.subtitle}>
            {users.length} total, {activeCount} active
          </div>
        </div>

        <button className={styles.addButton} onClick={() => setShowForm(true)}>
          <svg
            className={styles.addIcon}
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add employee
        </button>
      </header>

      {loading && <p className={styles.message}>Loading...</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {actionError && <p className={styles.error} role="alert">{actionError}</p>}
      {!loading && !error && users.length === 0 && (
        <p className={styles.message}>No users yet.</p>
      )}
      {!loading && !error && users.length > 0 && (
        <UserList
          users={users}
          currentUserId={me?.id}
          busyId={busyId}
          onDeactivate={(user) => setConfirmUser(user)}
          onReactivate={changeStatus}
        />
      )}

      {showForm && (
        <Modal title="Add employee" onClose={() => setShowForm(false)}>
          <AddUserForm
            onCreated={handleCreated}
            onCancel={() => setShowForm(false)}
          />
        </Modal>
      )}

      {confirmUser && (
        <Modal
          title="Deactivate employee?"
          width={420}
          onClose={() => setConfirmUser(null)}
        >
          <p className={styles.confirmText}>
            <strong>{confirmUser.name}</strong> will no longer be able to log
            in. Their attendance records are kept, and you can reactivate them
            at any time.
          </p>
          <div className={styles.confirmActions}>
            <button
              className={styles.cancelBtn}
              onClick={() => setConfirmUser(null)}
            >
              Cancel
            </button>
            <button
              className={styles.dangerSolid}
              disabled={busyId === confirmUser.id}
              onClick={() => changeStatus(confirmUser)}
            >
              {busyId === confirmUser.id ? 'Deactivating...' : 'Deactivate'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default EmployeesPage
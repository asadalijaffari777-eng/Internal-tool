import styles from './UserList.module.css'

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function UserList({ users, currentUserId, busyId, onDeactivate, onReactivate }) {
  return (
    <section className={styles.card}>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Role</th>
              <th>Status</th>
              <th>Created</th>
              <th className={styles.right}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const isMe = user.id === currentUserId
              const busy = busyId === user.id

              return (
                <tr key={user.id} className={user.isActive ? '' : styles.dim}>
                  <td>
                    <div className={styles.person}>
                      <span className={styles.avatar}>{initials(user.name)}</span>
                      <div>
                        <div className={styles.name}>
                          {user.name}
                          {isMe && <span className={styles.you}>You</span>}
                        </div>
                        <div className={styles.email}>{user.email}</div>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span
                      className={`${styles.pill} ${
                        user.role === 'ADMIN' ? styles.admin : styles.employee
                      }`}
                    >
                      {user.role === 'ADMIN' ? 'Admin' : 'Employee'}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`${styles.status} ${
                        user.isActive ? styles.statusOn : styles.statusOff
                      }`}
                    >
                      <span className={styles.dot} />
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  <td className={styles.muted}>
                    {new Date(user.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </td>

                  <td className={styles.right}>
                    {isMe ? (
                      <span className={styles.muted}>--</span>
                    ) : user.isActive ? (
                      <button
                        className={styles.dangerBtn}
                        disabled={busy}
                        onClick={() => onDeactivate(user)}
                      >
                        Deactivate
                      </button>
                    ) : (
                      <button
                        className={styles.plainBtn}
                        disabled={busy}
                        onClick={() => onReactivate(user)}
                      >
                        {busy ? '...' : 'Reactivate'}
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default UserList
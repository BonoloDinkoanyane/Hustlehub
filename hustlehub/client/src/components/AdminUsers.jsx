import { useEffect, useState } from 'react';
import { api } from '../api';

// admin-only screen
// the API refuses anyone else with a 403
export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/users')
      .then((data) => setUsers(data.users))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <section className="view-section">
      <div className="section-header">
        <div>
          <h2>Users</h2>
          <p className="section-subtitle">System administration and user role management</p>
        </div>
        {users.length > 0 && (
          <span className="count-badge">{users.length} registered</span>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="table-wrap">
        <table className="modern-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td className="user-email-cell">
                  <span className="avatar-sm" aria-hidden="true">
                    {u.email ? u.email[0].toUpperCase() : 'U'}
                  </span>
                  <span className="user-email-text">{u.email}</span>
                </td>
                <td>
                  <span className={`chip chip-${u.role}`}>
                    <span className="chip-dot" aria-hidden="true" />
                    {u.role}
                  </span>
                </td>
                <td className="user-joined-cell">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
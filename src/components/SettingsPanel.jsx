import React, { useCallback, useEffect, useState } from 'react';
import { createAdmin, getAllUsers } from '../services/api';
import './SettingsPanel.css';

const emptyAdminForm = {
  userName: '',
  email: '',
  password: '',
  sentimentAnalysis: false,
};

const SettingsPanel = ({ user }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [newAdmin, setNewAdmin] = useState(emptyAdminForm);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isAdmin = user?.roles?.includes('ADMIN');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await getAllUsers();
      setUsers(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setLoadError(error.response?.data?.message || 'Could not load users. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) fetchUsers();
  }, [isAdmin, fetchUsers]);

  const handleAdminChange = (event) => {
    const { name, value, type, checked } = event.target;
    setNewAdmin(current => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleCreateAdmin = async (event) => {
    event.preventDefault();
    setMessage('');
    setIsSubmitting(true);
    try {
      await createAdmin(newAdmin);
      setMessage('Admin account created.');
      setNewAdmin(emptyAdminForm);
      await fetchUsers();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Could not create the admin account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAdmin) {
    return (
      <section className="settings-panel card" aria-labelledby="settings-title">
        <h2 className="settings-title" id="settings-title">Settings</h2>
        <p className="settings-notice">Admin access is required to view this panel.</p>
      </section>
    );
  }

  const adminCount = users.filter(account => account.roles?.includes('ADMIN')).length;

  return (
    <section className="settings-panel card" aria-labelledby="settings-title">
      <header className="settings-heading">
        <div>
          <p className="settings-eyebrow">Workspace management</p>
          <h2 className="settings-title" id="settings-title">Admin Console</h2>
          <p className="settings-subtitle">Manage accounts and administrator access.</p>
        </div>
        <span className="admin-access-badge">Admin access</span>
      </header>

      <div className="admin-summary" aria-label="User totals">
        <div className="summary-card">
          <span className="summary-label">Registered users</span>
          <strong>{loading ? '—' : users.length}</strong>
        </div>
        <div className="summary-card">
          <span className="summary-label">Administrators</span>
          <strong>{loading ? '—' : adminCount}</strong>
        </div>
      </div>

      <div className="admin-layout">
        <section className="users-section" aria-labelledby="users-title">
          <div className="admin-section-heading">
            <div>
              <h3 id="users-title">Users</h3>
              <p>Account roles and journal analysis preferences.</p>
            </div>
            <button type="button" className="refresh-users-btn" onClick={fetchUsers} disabled={loading}>
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          {loadError ? (
            <div className="admin-feedback admin-feedback-error" role="alert">
              <span>{loadError}</span>
              <button type="button" onClick={fetchUsers}>Try again</button>
            </div>
          ) : loading && users.length === 0 ? (
            <p className="admin-empty-state">Loading users…</p>
          ) : users.length === 0 ? (
            <p className="admin-empty-state">No user accounts found.</p>
          ) : (
            <div className="users-table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th scope="col">User</th>
                    <th scope="col">Email</th>
                    <th scope="col">Roles</th>
                    <th scope="col">Sentiment analysis</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(account => (
                    <tr key={account.id || account.userName}>
                      <td className="user-name-cell">{account.userName}</td>
                      <td>{account.email || '—'}</td>
                      <td>
                        <div className="role-list">
                          {(account.roles || []).map(role => (
                            <span className={`role-badge ${role === 'ADMIN' ? 'role-badge-admin' : ''}`} key={role}>
                              {role}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>{account.sentimentAnalysis ? 'Enabled' : 'Disabled'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="admin-privacy-note">Journal entries and password data are not included in this user list.</p>
        </section>

        <section className="admin-form-section" aria-labelledby="create-admin-title">
          <div className="admin-section-heading">
            <div>
              <h3 id="create-admin-title">Create an admin</h3>
              <p>New accounts receive both User and Admin roles.</p>
            </div>
          </div>

          <form onSubmit={handleCreateAdmin} className="admin-form">
            <label className="admin-field">
              <span>Username</span>
              <input
                type="text"
                name="userName"
                value={newAdmin.userName}
                onChange={handleAdminChange}
                autoComplete="username"
                required
              />
            </label>
            <label className="admin-field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                value={newAdmin.email}
                onChange={handleAdminChange}
                autoComplete="email"
                required
              />
            </label>
            <label className="admin-field">
              <span>Temporary password</span>
              <input
                type="password"
                name="password"
                value={newAdmin.password}
                onChange={handleAdminChange}
                autoComplete="new-password"
                required
              />
            </label>
            <label className="admin-checkbox-field">
              <input
                type="checkbox"
                name="sentimentAnalysis"
                checked={newAdmin.sentimentAnalysis}
                onChange={handleAdminChange}
              />
              <span>Enable sentiment analysis</span>
            </label>
            <button type="submit" className="create-admin-btn" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account…' : 'Create admin account'}
            </button>
            {message && (
              <p className={`admin-feedback ${message.startsWith('Admin account') ? 'admin-feedback-success' : 'admin-feedback-error'}`} role="status">
                {message}
              </p>
            )}
          </form>
        </section>
      </div>
    </section>
  );
};

export default SettingsPanel;

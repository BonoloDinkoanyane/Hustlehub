import { useState } from 'react';
import { useAuth } from './AuthContext';
import AuthForm from './components/AuthForm';
import GigList from './components/GigList';
import MyGigs from './components/MyGigs';
import Bookings from './components/Bookings';
import Transactions from './components/Transactions';
import AdminUsers from './components/AdminUsers';

// the tabs each role sees
// this only controls what is displayed, not what is accessible
// the API enforces access on every request
const TABS = {
  client: [['gigs', 'Browse gigs'], ['bookings', 'My bookings'], ['transactions', 'Transactions']],
  freelancer: [['mine', 'My gigs'], ['bookings', 'Bookings received'], ['income', 'Income']],
  admin: [['gigs', 'All gigs'], ['users', 'Users'], ['transactions', 'Transactions']],
};

const VIEWS = {
  gigs: <GigList />,
  mine: <MyGigs />,
  bookings: <Bookings />,
  transactions: <Transactions />,
  income: <Transactions showIncome />,
  users: <AdminUsers />,
};

export default function App() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState(null);

  if (!user) return <AuthForm />;

  const tabs = TABS[user.role] ?? [];
  // Fall back to the first tab if the remembered one doesn't belong to this role (e.g. after switching accounts)
  const active = tabs.some(([key]) => key === tab) ? tab : tabs[0]?.[0];

    return (
    <div className="app-layout">
      <header className="topbar">
        <div className="brand">
          <div className="brand-logo" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="currentColor" fillOpacity="0.2" />
            </svg>
          </div>
          <h1>HustleHub<span>+</span></h1>
          <span className="brand-pill" aria-hidden="true">Marketplace</span>
        </div>
        <div className="who">
          <span className="avatar" aria-hidden="true">
            {user.email ? user.email[0].toUpperCase() : 'U'}
          </span>
          <div className="user-details">
            <span className="email">{user.email}</span>
            <span className={`badge badge-${user.role}`}>
              <span className="status-dot" aria-hidden="true"></span>
              {user.role}
            </span>
          </div>
          <button className="ghost logout-btn" onClick={logout}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Log out
          </button>
        </div>
      </header>
      <div className="app">
        <div className="nav-container">
          <nav className="tabs" aria-label="Main Navigation">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                className={key === active ? 'active' : ''}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
        <main className="main-content">
          {VIEWS[active] ?? <p className="muted">No screens available for this account.</p>}
        </main>
      </div>
    </div>
  );
}

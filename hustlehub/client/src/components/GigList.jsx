import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import GigCard from './GigCard';

// text is rendered through JSX only, so React escapes it
export default function GigList() {
  const { user } = useAuth();
  const [gigs, setGigs] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api('/gigs');
      setGigs(data.gigs);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api('/gigs')
      .then((data) => {
        if (active) setGigs(data.gigs);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function book(gigId) {
    setNotice('');
    try {
      await api('/bookings', { method: 'POST', body: { gigId } });
      setError('');
      setNotice('Booking confirmed. A transaction was recorded.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(gigId) {
    if (!window.confirm('Delete this gig?')) return;
    try {
      await api(`/gigs/${gigId}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="view-section">
      <div className="section-header">
        <div>
          <h2>Gigs</h2>
          <p className="section-subtitle">Discover and book verified freelance services</p>
        </div>
        {!loading && gigs.length > 0 && (
          <span className="count-badge">{gigs.length} {gigs.length === 1 ? 'gig' : 'gigs'}</span>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {loading && (
        <div className="state-panel">
          <span className="spinner" aria-hidden="true" />
          <p className="muted">Loading...</p>
        </div>
      )}
      {!loading && gigs.length === 0 && !error && (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
          </div>
          <p className="muted">No gigs yet.</p>
          <p className="empty-subtext">Freelancers will post new offerings here soon.</p>
        </div>
      )}
      <div className="grid">
        {gigs.map((gig) => (
          <GigCard key={gig._id} gig={gig}>
            {user.role === 'client' && (
              <button className="primary book-btn" onClick={() => book(gig._id)}>Book</button>
            )}
            {user.role === 'admin' && (
              <button className="danger delete-btn" onClick={() => remove(gig._id)}>Delete (admin)</button>
            )}
          </GigCard>
        ))}
      </div>
    </section>
  );
}
import { useEffect, useState } from 'react';
import { api } from '../api';

// API returns only the bookings that belong to the logged-in role and identity
export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/bookings')
      .then((data) => setBookings(data.bookings))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="view-section">
      <div className="section-header">
        <div>
          <h2>Bookings</h2>
          <p className="section-subtitle">Track your project bookings and client appointments</p>
        </div>
        {!loading && bookings.length > 0 && (
          <span className="count-badge">{bookings.length} total</span>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {loading && (
        <div className="state-panel">
          <span className="spinner" aria-hidden="true" />
          <p>Loading...</p>
        </div>
      )}
      {!loading && bookings.length === 0 && !error && (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </div>
          <p>No bookings yet.</p>
          <p className="empty-subtext">Bookings will appear here when services are booked.</p>
        </div>
      )}
      <div className="bookings-list">
        {bookings.map((b) => (
          <article key={b._id} className="card row booking-card">
            {/* gig is null if the gig was deleted after it was booked */}
            <div className="booking-main">
              <div className="booking-indicator" aria-hidden="true" />
              <div>
                <h3>{b.gig ? b.gig.title : 'Gig removed'}</h3>
                <span className="booking-ref">ID: {b._id.slice(-6)}</span>
              </div>
            </div>
            <div className="booking-meta">
              <span className="chip ok">
                <span className="chip-dot" aria-hidden="true" />
                {b.status}
              </span>
              <span className="muted date-chip">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                {new Date(b.createdAt).toLocaleString()}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
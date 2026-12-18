import { useEffect, useState } from 'react';
import { api } from '../api';
import { formatCurrency } from '../formatCurrency';

// showIncome adds the freelancer earnings summary 
// teext is rendered through JSX only
export default function Transactions({ showIncome = false }) {
  const [transactions, setTransactions] = useState([]);
  const [income, setIncome] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const requests = [api('/transactions')];
    if (showIncome) requests.push(api('/transactions/income'));

    Promise.all(requests)
      .then(([list, summary]) => {
        setTransactions(list.transactions);
        if (summary) setIncome(summary);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [showIncome]);

  const taxPct = income && income.totalEarned ? Math.round((income.taxEstimate / income.totalEarned) * 100) : 0;
  const netPct = income && income.totalEarned ? 100 - taxPct : 0;

  return (
    <section className="view-section">
      <div className="section-header">
        <div>
          <h2>{showIncome ? 'Income' : 'Transactions'}</h2>
          <p className="section-subtitle">
            {showIncome
              ? 'Real-time earnings overview and progressive tax estimation'
              : 'Complete history of all payments and settlements'}
          </p>
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {income && (
        <>
          <div className="income-summary">
            <div className="stat">
              <div className="stat-header">
                <span className="muted">Total earned</span>
                <span className="stat-icon-wrap" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="1" x2="12" y2="23" />
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </span>
              </div>
              <strong>{formatCurrency(income.totalEarned)}</strong>
              <span className="muted">from {income.bookingCount} booking(s)</span>
            </div>
            <div className="stat tax">
              <div className="stat-header">
                <span className="muted">Estimated tax</span>
                <span className="stat-icon-wrap" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                </span>
              </div>
              <strong>{formatCurrency(income.taxEstimate)}</strong>
              <span className="muted">progressive estimate</span>
            </div>
            <div className="stat net">
              <div className="stat-header">
                <span className="muted">Estimated after tax</span>
                <span className="stat-icon-wrap" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
              </div>
              <strong>{formatCurrency(income.totalEarned - income.taxEstimate)}</strong>
              <span className="muted">income remaining</span>
            </div>
          </div>
          <div className="panel tax-panel">
            <div className="tax-panel-header">
              <h3>Income allocation</h3>
              <div className="tax-legend">
                <span className="legend-item"><span className="legend-dot tax-dot" /> Tax ({taxPct}%)</span>
                <span className="legend-item"><span className="legend-dot net-dot" /> Take-home ({netPct}%)</span>
              </div>
            </div>
            <div className="bar-chart" role="img" aria-label="Estimated tax and after-tax income allocation">
              <span style={{ width: `${income.totalEarned ? income.taxEstimate / income.totalEarned * 100 : 0}%` }} />
              <span style={{ width: `${income.totalEarned ? (income.totalEarned - income.taxEstimate) / income.totalEarned * 100 : 0}%` }} />
            </div>
            <p className="muted tax-explanation">{income.taxRateExplanation}</p>
            <p className="muted tax-disclaimer">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              This is an approximate planning estimate, not professional tax advice.
            </p>
          </div>
        </>
      )}
      {loading && (
        <div className="state-panel">
          <span className="spinner" aria-hidden="true" />
          <p>Loading...</p>
        </div>
      )}
      {!loading && transactions.length === 0 && !error && (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          </div>
          <p>No transactions yet.</p>
          <p className="empty-subtext">Completed booking payments will be logged here automatically.</p>
        </div>
      )}
      <div className="transactions-list">
        {transactions.map((t) => (
          <article key={t._id} className="card row transaction-card">
            <div className="transaction-main">
              <div className="transaction-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div>
                <span className="price">{formatCurrency(t.amount)}</span>
                <span className="transaction-ref">ID: {t._id.slice(-6)}</span>
              </div>
            </div>
            <span className="muted date-chip">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              {new Date(t.createdAt).toLocaleString()}
            </span>
          </article>
        ))}
      </div>
    </section>
  );
}
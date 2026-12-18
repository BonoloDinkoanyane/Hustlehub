import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import GigCard from './GigCard';


const EMPTY = { title: '', description: '', price: '', category: '' };

// text is rendered through JSX only, so React escapes it
export default function MyGigs() {
  const [gigs, setGigs] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await api('/gigs/mine');
      setGigs(data.gigs);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api('/gigs/mine')
      .then((data) => {
        if (active) setGigs(data.gigs);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => { active = false; };
  }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    // quick checks for fast feedback
    // the API validates everything again
    const price = Number(form.price);

    if (!form.title.trim() || !form.description.trim()) 
        return setError('Title and description are required.');

    if (form.price === '' || !Number.isFinite(price) || price < 0) 
        return setError('Price must be a number of 0 or more.');

    // thw api requires price as a JSON number, 
    // so it is converted here rather than sent as text
    const body = {
      title: form.title.trim(),
      description: form.description.trim(),
      price,
      category: form.category.trim() || undefined,
    };

    try {
      if (editingId) await api(`/gigs/${editingId}`, { method: 'PUT', body });
      else await api('/gigs', { method: 'POST', body });
      setNotice(editingId ? 'Gig updated.' : 'Gig created.');
      setForm(EMPTY);
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(gig) {
    setEditingId(gig._id);
    setForm({ 
        title: gig.title, 
        description: gig.description, 
        price: String(gig.price), 
        category: gig.category 
        ?? '' 
    });
    setNotice('');
    setError('');
  }

  async function remove(id) {
    if (!window.confirm('Delete this gig?')) return;
    try {
      await api(`/gigs/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="view-section">
      <div className="section-header">
        <div>
          <h2>{editingId ? 'Edit gig' : 'Create a gig'}</h2>
          <p className="section-subtitle">
            {editingId
              ? 'Update your gig details, pricing, or description'
              : 'List a new service and start receiving bookings from clients'}
          </p>
        </div>
      </div>

      <form className="panel gig-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <label className="form-field full-width">
            <span>Title</span>
            <input
              name="title"
              value={form.title}
              onChange={change}
              maxLength={100}
              placeholder="e.g. Modern React & Node.js Web App Development"
            />
          </label>
          <label className="form-field full-width">
            <span>Description</span>
            <textarea
              name="description"
              value={form.description}
              onChange={change}
              maxLength={1000}
              placeholder="Describe what services you provide, deliverables, and turnaround time..."
            />
          </label>
          <label className="form-field">
            <span>Price</span>
            <input
              name="price"
              value={form.price}
              onChange={change}
              inputMode="decimal"
              placeholder="e.g. 1500"
            />
          </label>
          <label className="form-field">
            <span>Category (optional)</span>
            <input
              name="category"
              value={form.category}
              onChange={change}
              maxLength={50}
              placeholder="e.g. Development, Design, Writing"
            />
          </label>
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}

        <div className="actions form-actions">
          <button type="submit" className="primary">
            {editingId ? 'Save changes' : 'Create gig'}
          </button>
          {editingId && (
            <button
              type="button"
              className="ghost-dark"
              onClick={() => { setEditingId(null); setForm(EMPTY); }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="section-header my-gigs-header">
        <div>
          <h2>My gigs</h2>
          <p className="section-subtitle">Manage your active service listings and bookings</p>
        </div>
        {gigs.length > 0 && (
          <span className="count-badge">{gigs.length} active</span>
        )}
      </div>

      {gigs.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="12" y1="18" x2="12" y2="12" />
              <line x1="9" y1="15" x2="15" y2="15" />
            </svg>
          </div>
          <p className="muted">You haven&apos;t created any gigs yet.</p>
          <p className="empty-subtext">Use the form above to post your first gig and reach clients.</p>
        </div>
      )}

      <div className="grid">
        {gigs.map((gig) => (
          <GigCard key={gig._id} gig={gig}>
            <button className="edit-btn" onClick={() => startEdit(gig)}>
              Edit
            </button>
            <button className="danger delete-btn" onClick={() => remove(gig._id)}>
              Delete
            </button>
          </GigCard>
        ))}
      </div>
    </section>
  );

}
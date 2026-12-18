import { useState } from 'react';
import { useAuth } from '../AuthContext';

// mirrors the server's password rules for faster feedback
function passwordProblems(password) {
  const problems = [];
  if (password.length < 8) problems.push('Password must be at least 8 characters');
  if (!/\d/.test(password)) problems.push('Password must contain a number');
  if (!/[A-Z]/.test(password)) problems.push('Password must contain an uppercase letter');
  if (new TextEncoder().encode(password).length > 72) problems.push('Password must be 72 bytes or fewer');
  return problems;
}

export default function AuthForm() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('client');
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();

    const problems = [];
    if (!/^\S+@\S+\.\S+$/.test(email)) problems.push('Enter a valid email address');
    if (mode === 'register') problems.push(...passwordProblems(password));
    else if (!password) problems.push('Password is required');
    if (problems.length) return setErrors(problems);

    setErrors([]);

    setBusy(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(email, password, role);
    } catch (err) {
      setErrors([err.message]); 
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-ambient-glow" aria-hidden="true" />
      <div className="app narrow auth-card">
        <div className="auth-header">
          <div className="auth-logo-badge" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="currentColor" fillOpacity="0.2" />
            </svg>
          </div>
          <h1>HustleHub<span>+</span></h1>
          <p className="auth-tagline">On-demand freelance services & talent</p>
        </div>

        <h2>{mode === 'login' ? 'Log in' : 'Create an account'}</h2>

        <form onSubmit={submit} noValidate className="auth-form">
          <label>
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              placeholder="name@example.com"
            />
          </label>
          <label>
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="••••••••"
            />
          </label>
          {mode === 'register' && (
            <label>
              <span>I want to</span>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="client">
                  Hire freelancers (client)
                </option>
                <option value="freelancer">
                  Offer services (freelancer)
                </option>
              </select>
            </label>
          )}

          {errors.length > 0 && (
            <ul className="error" role="alert">
              {errors.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}

          <button type="submit" className="primary auth-submit" disabled={busy}>
            {busy ? (
              <span className="btn-loading">
                <span className="spinner" aria-hidden="true" />
                Please wait...
              </span>
            ) : mode === 'login' ? 'Log in' : 'Register'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            {mode === 'login' ? 'No account yet? ' : 'Already registered? '}
            <button
              className="link"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setErrors([]);
              }}
            >
              {mode === 'login' ? 'Register' : 'Log in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';
import { api } from '../src/api';
import { useAuth } from '../src/AuthContext';

vi.mock('../src/api', () => ({ api: vi.fn(), setToken: vi.fn(), setUnauthorizedHandler: vi.fn() }));
vi.mock('../src/AuthContext', () => ({ useAuth: vi.fn() }));

const logout = vi.fn();

function renderAs(role) {
  useAuth.mockReturnValue({
    user: role ? { id: 'u1', email: 'x@y.co', role } : null,
    login: vi.fn(),
    register: vi.fn(),
    logout,
  });
  render(<App />);
}

beforeEach(() => {
  vi.clearAllMocks();
  api.mockResolvedValue({ gigs: [], bookings: [], transactions: [], users: [], totalEarned: 0, bookingCount: 0 });
});

describe('App navigation', () => {
  it('shows the login form when nobody is logged in', () => {
    renderAs(null);
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('gives a client the client tabs only', async () => {
    renderAs('client');
    expect(await screen.findByRole('button', { name: 'Browse gigs' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'My bookings' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'My gigs' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Users' })).not.toBeInTheDocument();
  });

  it('gives a freelancer the freelancer tabs', async () => {
    renderAs('freelancer');
    expect(await screen.findByRole('button', { name: 'My gigs' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bookings received' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Income' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Browse gigs' })).not.toBeInTheDocument();
  });

  it('gives an admin the admin tabs', async () => {
    renderAs('admin');
    expect(await screen.findByRole('button', { name: 'All gigs' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Users' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'My gigs' })).not.toBeInTheDocument();
  });

  it('switches screens when a tab is clicked', async () => {
    const user = userEvent.setup();
    renderAs('client');
    await user.click(await screen.findByRole('button', { name: 'My bookings' }));
    expect(await screen.findByRole('heading', { name: 'Bookings' })).toBeInTheDocument();
  });

  it('logs out when the button is clicked', async () => {
    const user = userEvent.setup();
    renderAs('client');
    await user.click(await screen.findByRole('button', { name: 'Log out' }));
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
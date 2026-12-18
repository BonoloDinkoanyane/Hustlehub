import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GigList from '../src/components/GigList';
import { api } from '../src/api';
import { useAuth } from '../src/AuthContext';

vi.mock('../src/api', () => ({ api: vi.fn() }));
vi.mock('../src/AuthContext', () => ({ useAuth: vi.fn() }));

const gigs = [
  { _id: 'g1', title: 'Logo design', description: 'Three concepts', price: 1250.5, category: 'Design' },
  { _id: 'g2', title: 'CV rewrite', description: 'Tailored to the role', price: 90 },
];

function loggedInAs(role) {
  useAuth.mockReturnValue({ user: { id: 'u1', email: 'x@y.co', role } });
}

beforeEach(() => {
  vi.clearAllMocks();
  api.mockImplementation(async (path) => (path === '/gigs' ? { gigs } : { success: true }));
});

describe('GigList', () => {
  it('lists the gigs returned by the API', async () => {
    loggedInAs('client');
    render(<GigList />);
    expect(await screen.findByText('Logo design')).toBeInTheDocument();
    expect(screen.getByText('CV rewrite')).toBeInTheDocument();
    expect(screen.getByText(/R 1 250\.50/)).toBeInTheDocument();
  });

  it('lets a client book a gig and confirms it', async () => {
    loggedInAs('client');
    const user = userEvent.setup();
    render(<GigList />);

    const buttons = await screen.findAllByRole('button', { name: 'Book' });
    await user.click(buttons[0]);

    expect(api).toHaveBeenCalledWith('/bookings', { method: 'POST', body: { gigId: 'g1' } });
    expect(await screen.findByText(/Booking confirmed/)).toBeInTheDocument();
  });

  it('shows the server message if a booking is refused', async () => {
    loggedInAs('client');
    api.mockImplementation(async (path) => {
      if (path === '/gigs') return { gigs };
      throw new Error('Too many booking requests. Please try again in 15 minutes.');
    });
    const user = userEvent.setup();
    render(<GigList />);

    const buttons = await screen.findAllByRole('button', { name: 'Book' });
    await user.click(buttons[0]);

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many booking requests');
  });

  it('shows only the actions a role may use', async () => {
    loggedInAs('admin');
    render(<GigList />);
    await screen.findByText('Logo design');
    expect(screen.queryByRole('button', { name: 'Book' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Delete (admin)' })).toHaveLength(2);
  });

  it('gives a client no delete button', async () => {
    loggedInAs('client');
    render(<GigList />);
    await screen.findByText('Logo design');
    expect(screen.queryByRole('button', { name: 'Delete (admin)' })).not.toBeInTheDocument();
  });

  it('shows a readable error when the gigs cannot be loaded', async () => {
    loggedInAs('client');
    api.mockRejectedValue(new Error('Cannot reach the server. Check your connection and try again.'));
    render(<GigList />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  });

  it('renders hostile text as plain text instead of executing it', async () => {
    loggedInAs('client');
    api.mockImplementation(async () => ({
      gigs: [{ _id: 'x', title: '<img src=x onerror=alert(1)>', description: '<script>alert(1)</script>', price: 5 }],
    }));
    render(<GigList />);

    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('script')).toBeNull();
  });
});
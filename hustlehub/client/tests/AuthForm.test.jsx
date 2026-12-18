import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthForm from '../src/components/AuthForm';
import { useAuth } from '../src/AuthContext';

//the real auth context is replaced, so these tests need no server
vi.mock('../src/AuthContext', () => ({ useAuth: vi.fn() }));

let login;
let register;

beforeEach(() => {
  login = vi.fn().mockResolvedValue(undefined);
  register = vi.fn().mockResolvedValue(undefined);
  useAuth.mockReturnValue({ login, register });
});

describe('AuthForm', () => {
  it('renders the login form', () => {
    render(<AuthForm />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
  });

  it('shows validation messages and does not call the API for empty input', async () => {
    const user = userEvent.setup();
    render(<AuthForm />);
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('calls login with the entered credentials', async () => {
    const user = userEvent.setup();
    render(<AuthForm />);
    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.type(screen.getByLabelText('Password'), 'Password1');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(login).toHaveBeenCalledWith('a@b.co', 'Password1'));
  });

  it('shows the server error message when login fails, without crashing', async () => {
    login.mockRejectedValue(new Error('Invalid email or password.'));
    const user = userEvent.setup();
    render(<AuthForm />);
    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.type(screen.getByLabelText('Password'), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
  });

  it('switches to registration, shows the role choice and reports weak passwords', async () => {
    const user = userEvent.setup();
    render(<AuthForm />);
    await user.click(screen.getByRole('button', { name: 'Register' }));
    expect(screen.getByLabelText('I want to')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.type(screen.getByLabelText('Password'), 'abc');
    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(await screen.findByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(screen.getByText('Password must contain a number')).toBeInTheDocument();
    expect(screen.getByText('Password must contain an uppercase letter')).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it('registers with the chosen role', async () => {
    const user = userEvent.setup();
    render(<AuthForm />);
    await user.click(screen.getByRole('button', { name: 'Register' }));
    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.type(screen.getByLabelText('Password'), 'Password1');
    await user.selectOptions(screen.getByLabelText('I want to'), 'freelancer');
    await user.click(screen.getByRole('button', { name: 'Register' }));
    await waitFor(() => expect(register).toHaveBeenCalledWith('a@b.co', 'Password1', 'freelancer'));
  });
});
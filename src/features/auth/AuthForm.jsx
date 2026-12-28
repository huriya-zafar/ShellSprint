import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from './AuthProvider.jsx';
import { messageFor, validate } from './authErrors.js';

export default function AuthForm({ registering }) {
  const { user, loading, available, login, register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const title = registering ? 'Create account' : 'Log in';

  async function submit(e) {
    e.preventDefault();
    const problem = validate(values, registering);
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      if (registering) await register(values.name.trim(), values.email.trim(), values.password);
      else await login(values.email.trim(), values.password);
      navigate('/');
    } catch (failure) {
      setError(messageFor(failure));
      setBusy(false);
    }
  }
  const field = (key, label, type, autoComplete) => (
    <label className="mt-3 block">{label}
      <input type={type} autoComplete={autoComplete} value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} className="mt-1 block w-full border border-line bg-bg p-2" />
    </label>
  );

  return (
    <section className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold">{title}</h1>
      {!available ? <p className="mt-3">Accounts are unavailable because Firebase is not configured. You can still use the site as a guest.</p>
        : loading ? <p className="mt-3">Checking your session.</p>
        : user && !busy ? <p className="mt-3">You are signed in as {user.name}.</p>
        : (
          <form noValidate onSubmit={submit}>
            {registering && field('name', 'Name', 'text', 'name')}
            {field('email', 'Email', 'email', 'email')}
            {field('password', 'Password', 'password', registering ? 'new-password' : 'current-password')}
            {registering && field('confirm', 'Confirm password', 'password', 'new-password')}
            {error && <p role="alert" className="mt-3 border border-ink p-2">Error: {error}</p>}
            <button disabled={busy} className="mt-4 border border-ink bg-surface px-4 py-2">{busy ? 'Please wait' : title}</button>
            <p className="mt-4">{registering ? 'Have an account? ' : 'New here? '}
              <Link to={registering ? '/login' : '/register'} className="underline">{registering ? 'Log in' : 'Create account'}</Link></p>
          </form>
        )}
    </section>
  );
}

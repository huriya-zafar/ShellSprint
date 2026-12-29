import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from './AuthProvider.jsx';

export default function AccountMenu() {
  const { user, loading, logout } = useAuth();
  const [failed, setFailed] = useState(false);
  if (loading) return null;
  if (!user) return <Link to="/login" className="underline">Log in</Link>;
  const leave = () => { setFailed(false); logout().catch(() => setFailed(true)); };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link to="/dashboard" className="underline">Dashboard</Link>
      <span className="break-all">{user.name}</span>
      <button onClick={leave} className="border border-line px-3 py-1">Log out</button>
      {failed && <span role="alert">Error: could not log out. Try again.</span>}
    </div>
  );
}

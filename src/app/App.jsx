import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router';
import Home from '../pages/Home.jsx';
import Learn from '../pages/Learn.jsx';
import Missions from '../pages/Missions.jsx';
import Quiz from '../pages/Quiz.jsx';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import AccountMenu from '../features/auth/AccountMenu.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import Terminal from '../pages/Terminal.jsx';

export default function App() {
  // Only used on narrow screens, where the links sit behind a Menu button.
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setMenuOpen(false), [pathname]);
  return (
    <div className="mx-auto max-w-5xl px-4">
      <header className="flex flex-wrap justify-between gap-2 border-b border-line py-4">
        <Link to="/" className="font-bold">ShellSprint</Link>
        <button type="button" className="menu-button border border-line px-4" aria-expanded={menuOpen} aria-controls="site-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Close' : 'Menu'}</button>
        <div id="site-menu" className={menuOpen ? 'site-menu is-open' : 'site-menu'} onClick={(e) => e.target.closest('a') && setMenuOpen(false)}>
          <nav className="flex flex-wrap gap-4">
            <NavLink to="/" end className="aria-[current=page]:underline">Home</NavLink>
            <NavLink to="/learn" className="aria-[current=page]:underline">Learn Commands</NavLink>
            <NavLink to="/missions" className="aria-[current=page]:underline">Mission Mode</NavLink>
            <NavLink to="/quiz" className="aria-[current=page]:underline">Quizzes</NavLink>
            <NavLink to="/terminal" className="aria-[current=page]:underline">Practice Terminal</NavLink>
          </nav>
          <AccountMenu />
        </div>
      </header>
      <main className="py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/learn/:id?" element={<Learn />} />
          <Route path="/missions/:id?" element={<Missions />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/terminal" element={<Terminal />} />
          <Route path="*" element={<p>Page not found. <Link to="/" className="underline">Go to Home</Link></p>} />
        </Routes>
      </main>
    </div>
  );
}

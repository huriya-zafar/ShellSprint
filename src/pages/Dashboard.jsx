import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { loadProgress } from '../services/progress.js';
import { buildStats } from '../features/progress/stats.js';
import { Bar, Trend } from '../features/progress/Charts.jsx';
import Hero3D from '../features/progress/Hero3D.jsx';
import { LESSONS } from '../data/lessons.js';
import { MISSIONS } from '../data/missions.js';

function Content({ user }) {
  const [result, setResult] = useState({ loading: true });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    setResult({ loading: true });
    loadProgress(user.uid).then((data) => live && setResult({ stats: buildStats(data) }), (error) => live && setResult({ error: error.code ?? 'unknown' }));
    return () => { live = false; };
  }, [user.uid, tries]);

  if (result.loading) return <div role="status" aria-label="Loading progress" className="grid gap-3 motion-safe:animate-pulse">{[1, 2, 3].map((n) => <div key={n} className="h-28 border border-line bg-surface" />)}</div>;
  if (result.error) return <div role="alert" className="panel">Error: progress could not be loaded ({result.error}). <button onClick={() => setTries(tries + 1)} className="border border-line px-3 py-1">Try again</button></div>;
  const s = result.stats;
  const show = (v) => (v === null ? 'None yet' : `${v}%`);
  const cards = [['Lessons completed', `${s.completed} / ${LESSONS.length}`], ['Missions completed', `${s.missions} / ${MISSIONS.length}`],
    ['Quiz attempts', s.attempts.length], ['Best quiz score', show(s.best)], ['Quiz accuracy', show(s.accuracy)]];
  return (
    <div className="grid gap-4">
      <Hero3D name={user.name} overall={s.overall} />
      <section className="grid grid-cols-2 gap-2 md:grid-cols-5">
        {cards.map(([label, value]) => <div key={label} className="panel"><p className="text-sm">{label}</p><p className="text-2xl font-bold">{value}</p></div>)}
      </section>
      <section className="panel bg-surface"><h2 className="font-bold">Continue learning</h2>
        {s.next ? <Link to={s.next.to} className="underline">{s.next.label}</Link> : <p>Everything is complete.</p>}</section>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="panel"><h2 className="font-bold">Lessons by category</h2><p className="text-sm">{s.inProgress} in progress</p>
          {s.categories.map((c) => <Bar key={c.name} label={c.name} value={c.done} max={c.total} />)}</section>
        <section className="panel"><h2 className="font-bold">Missions and quizzes</h2>
          <Bar label="Missions" value={s.missions} max={MISSIONS.length} />
          {s.levels.map((l) => <Bar key={l.level} label={`${l.level} best`} value={l.best ?? 0} max={100} text={l.count ? `${l.best}% (average ${l.average}%, ${l.count} tries)` : 'Not attempted'} />)}
          <p className="mt-3 text-sm">Incorrect-only retries: {s.retries}. They do not change scores.</p></section>
        <section className="panel"><h2 className="font-bold">Quiz performance over time</h2><Trend attempts={s.attempts} /></section>
        <section className="panel"><h2 className="font-bold">Recent activity</h2>
          {s.recent.length ? <ul>{s.recent.map((r, i) => <li key={i} className="border-t border-line py-1 text-sm">{r.text} ({new Date(r.at).toLocaleDateString()})</li>)}</ul> : <p>No activity yet. Start with a lesson.</p>}</section>
      </div>
      <section className="panel"><h2 className="font-bold">All commands</h2><p className="text-sm">Filled: completed. Bright border: in progress.</p>
        <div className="mt-2 flex flex-wrap gap-1">{LESSONS.map((l) => {
          const state = s.status.get(l.id);
          return <Link key={l.id} to={`/learn/${l.id}`} aria-label={`${l.id}: ${state?.replace('_', ' ') ?? 'not started'}`} className={`border px-2 py-1 font-mono text-xs ${state === 'completed' ? 'border-ink bg-ink text-bg' : state ? 'border-ink' : 'border-line'}`}>{l.id}</Link>;
        })}</div></section>
      <p className="text-sm">Overall progress counts lessons, missions, and quiz levels passed with 70% or more.</p>
    </div>
  );
}

export default function Dashboard() {
  const { user, loading } = useAuth();
  if (loading) return <p role="status">Checking your session.</p>;
  if (!user) return <p>Log in to see your dashboard. <Link to="/login" className="underline">Go to login</Link></p>;
  return <Content key={user.uid} user={user} />;
}

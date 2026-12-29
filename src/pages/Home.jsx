import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { createState, prompt, run } from '../engine/engine.js';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The sample session is produced by the real simulator, so it cannot show false output.
function sample() {
  let state = createState();
  return ['pwd', 'ls', 'mkdir lab', 'cd lab', 'touch notes.txt', 'ls'].map((line) => {
    const before = prompt(state).replace('student@shellsprint:', '');
    const result = run(state, line);
    state = result.state;
    return { before, line, output: result.output };
  });
}
const SESSION = sample();
const LABELS = ['ls', 'cd', 'pwd', 'mkdir', 'touch'];
const SECTIONS = [
  ['/learn', 'learn', 'Learn Commands', 'Read lessons for all 61 commands, with examples and limits.'],
  ['/terminal', 'practice', 'Practice Terminal', 'Try commands on virtual files.'],
  ['/missions', 'missions', 'Mission Mode', 'Complete practical tasks checked against the filesystem.'],
  ['/quiz', 'quiz', 'Quizzes', 'Test yourself at three levels and read the explanations.'],
];

export default function Home() {
  const stage = useRef(null);
  const sections = useRef(null);

  // Content is only hidden when it can be revealed again.
  useEffect(() => {
    if (calm() || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('home-waiting');
      observer.unobserve(entry.target);
    }), { threshold: 0.2 });
    for (const item of sections.current.children) { item.classList.add('home-waiting'); observer.observe(item); }
    return () => observer.disconnect();
  }, []);

  function tilt(e) {
    if (e.pointerType !== 'mouse' || calm()) return;
    const box = e.currentTarget.getBoundingClientRect();
    stage.current.style.setProperty('--tilt-y', `${((e.clientX - box.left) / box.width - 0.5) * 14}deg`);
    stage.current.style.setProperty('--tilt-x', `${(0.5 - (e.clientY - box.top) / box.height) * 10}deg`);
  }
  const rest = () => { stage.current.style.removeProperty('--tilt-x'); stage.current.style.removeProperty('--tilt-y'); };

  return (
    <>
      <section className="home-hero grid items-center gap-10 py-10 lg:grid-cols-[2fr_3fr]">
        <div className="min-w-0">
          <p className="font-mono text-sm">$ man shellsprint</p>
          <h1 className="home-title mt-3 text-4xl font-bold leading-tight">Practise Linux commands without risking a real system</h1>
          <p className="mt-4 max-w-lg">Type commands into a simulated terminal and watch its virtual files change. Nothing runs on your computer.</p>
          <Link to="/terminal" className="home-cta mt-8 inline-block border border-ink bg-surface px-5 py-3">Open the terminal</Link>
        </div>
        <div className="home-view" onPointerMove={tilt} onPointerLeave={rest}>
          <div ref={stage} className="home-stage">
            <div aria-hidden="true" className="home-shadow" />
            <figure aria-label="Sample terminal session" className="home-window font-mono text-sm">
              <figcaption className="border-b border-line bg-surface px-3 py-2">student@shellsprint (simulated)</figcaption>
              <div className="p-4">
                {SESSION.map((step, i) => (
                  <div key={i}>
                    <div>{step.before} {step.line}</div>
                    {step.output && <div className="whitespace-pre-wrap">{step.output}</div>}
                  </div>
                ))}
                <span aria-hidden="true" className="home-cursor" />
              </div>
            </figure>
            <nav aria-label="Popular command lessons" className="home-labels">
              {LABELS.map((id) => <Link key={id} to={`/learn/${id}`} className={`home-label home-label-${id} font-mono`}>{id}</Link>)}
            </nav>
          </div>
        </div>
      </section>
      <section ref={sections} aria-label="What you can do" className="grid gap-3 border-t border-line py-10 sm:grid-cols-2">
        {SECTIONS.map(([to, tag, title, text]) => (
          <Link key={to} to={to} className="home-card block border border-line p-5">
            <span className="font-mono text-sm">~/{tag}</span>
            <span className="mt-2 block text-xl font-bold">{title}</span>
            <span className="mt-1 block">{text}</span>
          </Link>
        ))}
      </section>
    </>
  );
}

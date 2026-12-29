import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { MISSIONS, LEVELS, startMission } from '../data/missions.js';
import { useRecord } from '../features/progress/useRecord.js';
import { completeMission } from '../services/progress.js';
import Terminal from './Terminal.jsx';

const button = 'border border-line px-3 py-2';

function Mission({ mission }) {
  const fresh = () => ({ state: startMission(mission), outputs: [] });
  const [attempt, setAttempt] = useState(fresh);
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const [solution, setSolution] = useState(false);
  const done = mission.check(attempt.state, attempt.outputs);
  const saved = useRecord(mission.id, done, (uid) => completeMission(uid, mission.id));
  const reset = () => { setAttempt(fresh()); setRound(round + 1); setHint(false); setSolution(false); };

  return (
    <article className="min-w-0">
      <Link to="/missions" className="underline">All missions</Link>
      <h1 className="mt-3 text-2xl font-bold">{mission.title}</h1>
      <p className="text-sm">{mission.level}</p>
      <p className="mt-3">{mission.description}</p>
      <ol className="mt-3 list-decimal pl-5">{mission.tasks.map((task) => <li key={task}>{task}</li>)}</ol>
      <div className="mt-4 flex flex-wrap gap-2">
        {!open && <button className={`${button} bg-surface`} onClick={() => setOpen(true)}>Open Terminal</button>}
        <button className={button} aria-expanded={hint} onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Hint'}</button>
        <button className={button} aria-expanded={solution} onClick={() => setSolution(!solution)}>{solution ? 'Hide solution' : 'Show solution'}</button>
        <button className={button} onClick={reset}>Reset mission</button>
      </div>
      {hint && <p className="mt-3 border border-line p-3">{mission.hint}</p>}
      {solution && (
        <div className="mt-3 border border-line bg-surface p-3">
          <pre className="overflow-x-auto font-mono text-sm">{mission.solution.join('\n')}</pre>
          <p className="mt-2">{mission.why}</p>
        </div>
      )}
      <p role="status" className={done ? 'mt-4 border border-ink bg-surface p-3 font-bold' : ''}>{done ? 'Mission complete.' : ''}</p>
      {done && <p className="mt-2 text-sm">{saved}</p>}
      {open && (
        <div className="mt-4">
          <Terminal key={round} create={() => attempt.state} showCommands={false}
            onChange={(state, output) => setAttempt((a) => ({ state, outputs: [...a.outputs, output] }))} />
        </div>
      )}
    </article>
  );
}

export default function Missions() {
  const { id } = useParams();
  const mission = MISSIONS.find((m) => m.id === id);
  if (mission) return <Mission key={mission.id} mission={mission} />;
  return (
    <div>
      <h1 className="text-2xl font-bold">Mission Mode</h1>
      <p className="mt-2">{id ? 'No mission with that name. ' : ''}Each mission starts on its own virtual machine. Log in to save completed missions.</p>
      {LEVELS.map((level) => (
        <section key={level} className="mt-6">
          <h2 className="font-bold">{level}</h2>
          <ul className="mt-2">
            {MISSIONS.filter((m) => m.level === level).map((m) => (
              <li key={m.id} className="border-t border-line"><Link to={`/missions/${m.id}`} className="block py-2 underline">{m.title}</Link></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

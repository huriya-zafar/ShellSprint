import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { LESSONS, CATEGORIES, SETUP, filterLessons, transcript, practiceState } from '../data/lessons.js';
import Terminal from './Terminal.jsx';
import { practised } from '../features/progress/stats.js';
import { useRecord } from '../features/progress/useRecord.js';
import { openLesson, completeLesson } from '../services/progress.js';
import { useAuth } from '../features/auth/AuthProvider.jsx';

function Lesson({ lesson }) {
  const rows = [['What it is for', lesson.use], ['Syntax', <code className="font-mono">{lesson.syntax}</code>], ['Options', lesson.options],
    ['Common mistake', lesson.mistake], ['Simulator', `${lesson.coverage}. ${lesson.limit}`]];
  const [practising, setPractising] = useState(false);
  const [done, setDone] = useState(false);
  const { user } = useAuth();
  useRecord(`open-${lesson.id}`, Boolean(user), (uid) => openLesson(uid, lesson.id));
  const saved = useRecord(lesson.id, done, (uid) => completeLesson(uid, lesson.id));
  return (
    <article className="min-w-0">
      <h2 className="font-mono text-2xl">{lesson.id}</h2>
      <p className="text-sm">{lesson.category}. Level: {lesson.level}. Safety: {lesson.safety}.</p>
      <p className="mt-4">{lesson.explanation}</p>
      {rows.map(([title, body]) => (
        <div key={title} className="mt-4 border-t border-line pt-3"><h3 className="font-bold">{title}</h3><p>{body}</p></div>
      ))}
      <h3 className="mt-4 border-t border-line pt-3 font-bold">Examples and expected output</h3>
      <p className="text-sm">Each starts fresh, with these lines already run: <code className="font-mono">{SETUP.join('; ')}</code>. Your dates and times will differ.</p>
      {lesson.examples.map((steps, i) => (
        <pre key={i} className="mt-3 overflow-x-auto border border-line bg-surface p-3 font-mono text-sm">{transcript(steps)}</pre>
      ))}
      <div className="mt-4 border-t border-line pt-3">
        <h3 className="font-bold">Practice to complete this lesson</h3>
        <p>Run <code className="font-mono">{lesson.id}</code> successfully here to mark the lesson completed.</p>
        {!practising && <button className="mt-2 border border-line bg-surface px-3 py-2" onClick={() => setPractising(true)}>Start practice</button>}
        <p role="status" className="mt-2">{done ? `Practice passed. ${saved}` : ''}</p>
        {practising && <Terminal create={practiceState} showCommands={false} onChange={(s, o, run) => run && practised(lesson.id, run.line, run.failed) && setDone(true)} />}
      </div>
    </article>
  );
}

export default function Learn() {
  const { id } = useParams();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const found = filterLessons(query, category);
  const lesson = LESSONS.find((l) => l.id === id);
  return (
    <div className="grid gap-6 md:grid-cols-[14rem_1fr]">
      <aside>
        <input aria-label="Search commands" placeholder="Search commands" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full border border-line bg-bg p-2" />
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="mt-2 w-full border border-line bg-bg p-2">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <ul className="mt-3 max-h-64 overflow-auto md:max-h-[70vh]">
          {found.map((l) => (
            <li key={l.id}><Link to={`/learn/${l.id}`} aria-current={l.id === id ? 'page' : undefined} className="block border-t border-line px-2 py-1 font-mono aria-[current=page]:bg-surface">{l.id}</Link></li>
          ))}
        </ul>
        {!found.length && <p className="mt-2">No commands match.</p>}
      </aside>
      {lesson ? <Lesson key={lesson.id} lesson={lesson} /> : <p>{id ? 'No lesson with that name.' : 'Choose a command to read its lesson.'}</p>}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import Viewer from '../components/Viewer.jsx';
import { saveFile } from '../engine/tools.js';
import { createState, run, prompt, COMMANDS } from '../engine/engine.js';

export default function Terminal({ create = createState, onChange, showCommands = true }) {
  const [state, setState] = useState(create);
  const [lines, setLines] = useState(['Simulated shell. Files reset when you leave this page.']);
  const [input, setInput] = useState('');
  const [past, setPast] = useState([]);
  const [at, setAt] = useState(0);
  const [screen, setScreen] = useState(null);
  const log = useRef(null);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [lines, screen]);

  function submit(e) {
    e.preventDefault();
    const result = run(state, input);
    const shown = `${state.pending.length ? '' : prompt(state)} ${input}`;
    setState(result.state);
    onChange?.(result.state, result.output, { line: input, failed: result.failed });
    setScreen(result.ui ?? null);
    setLines(result.clear ? [] : [...lines, shown, ...(result.output ? [result.output] : [])]);
    const next = input.trim() ? [...past, input] : past;
    setPast(next); setAt(next.length); setInput('');
  }
  function onKey(e) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const i = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
    setAt(i); setInput(past[i] ?? '');
  }

  function save(content) {
    const next = structuredClone(state);
    try { saveFile(next, screen.path, content, screen.user); } catch (error) { return error.message; }
    setState(next);
    onChange?.(next, '');
    return '';
  }

  return (
    <div className={showCommands ? 'grid gap-6 md:grid-cols-[1fr_16rem]' : 'grid'}>
      {screen ? <div className="min-w-0"><Viewer ui={screen} onSave={save} onClose={() => setScreen(null)} /></div> : <section className="min-w-0 self-start border border-line p-3 font-mono text-sm">
        <div ref={log} role="log" aria-label="Terminal output" className="h-96 overflow-auto whitespace-pre-wrap break-words">
          {lines.map((line, i) => <div key={i}>{line}</div>)}
        </div>
        <form onSubmit={submit} className="flex flex-wrap gap-2 border-t border-line pt-3">
          <span>{state.pending.length ? 'y/n' : prompt(state)}</span>
          <input aria-label="Command" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey}
            className="min-w-32 flex-1 bg-bg" autoComplete="off" autoCapitalize="none" spellCheck="false" />
          <button className="border border-line px-3">Run</button>
        </form>
      </section>}
      {showCommands && <aside className="text-sm">
        <h2 className="font-bold">Available commands</h2>
        <p className="mt-1">F: works on virtual data. P: reduced subset. Only the options shown are supported.</p>
        <ul className="mt-3">
          {Object.entries(COMMANDS).map(([name, c]) => (
            <li key={name} className="border-t border-line py-2">
              <code className="font-mono">{c.syntax}</code> ({c.type ?? 'F'})
              <div>Limit: {c.limit}</div>
            </li>
          ))}
        </ul>
      </aside>}
    </div>
  );
}

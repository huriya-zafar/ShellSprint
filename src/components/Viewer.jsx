import { useState } from 'react';
import { viCommand, deleteLine, findLine } from '../engine/tools.js';

const PAGE = 15;
const focusOnOpen = (element) => element?.focus();
export default function Viewer({ ui, onSave, onClose }) {
  const [text, setText] = useState(ui.content.replace(/\n$/, ''));
  const [saved, setSaved] = useState(text);
  const [mode, setMode] = useState('normal');
  const [command, setCommand] = useState('');
  const [message, setMessage] = useState('');
  const [top, setTop] = useState(0);
  const [term, setTerm] = useState('');
  const [last, setLast] = useState('');
  const dirty = text !== saved;
  const button = 'border border-line px-3 py-1';

  function save() {
    const error = onSave(text ? `${text}\n` : '');
    setMessage(error || 'Written');
    if (!error) setSaved(text);
    return !error;
  }

  if (ui.type === 'less') {
    const lines = text.split('\n');
    const move = (n) => setTop(Math.max(0, Math.min(lines.length - 1, n)));
    const search = (value, from) => {
      const found = findLine(lines, value, from);
      if (found < 0) setMessage('Pattern not found'); else { move(found); setMessage(''); }
    };
    const keys = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'q') onClose();
      else if (e.key === ' ') move(top + PAGE);
      else if (e.key === 'b') move(top - PAGE);
      else if (e.key === 'n' && last) search(last, top + 1);
      else return;
      e.preventDefault();
    };
    return (
      <section onKeyDown={keys} className="border border-line p-3 font-mono text-sm">
        <pre tabIndex={0} ref={focusOnOpen} aria-label="Pager" className="h-96 overflow-auto">{lines.slice(top, top + PAGE).join('\n')}</pre>
        <p>{ui.path} line {top + 1} of {lines.length}. {message}</p>
        <div className="flex flex-wrap gap-2">
          <button className={button} onClick={() => move(top - PAGE)}>Back (b)</button>
          <button className={button} onClick={() => move(top + PAGE)}>Next (space)</button>
          <form onSubmit={(e) => { e.preventDefault(); setLast(term); search(term, top); }}>
            <input aria-label="Search" placeholder="/ search" value={term} onChange={(e) => setTerm(e.target.value)} className="border border-line bg-bg px-2 py-1" />
          </form>
          <button className={button} onClick={onClose}>Quit (q)</button>
        </div>
      </section>
    );
  }

  const vi = ui.type === 'vi';
  const exit = () => (dirty ? setMode('confirm') : onClose());
  const keys = (e) => {
    if (!vi) {
      if (e.ctrlKey && e.key === 'o') { e.preventDefault(); save(); }
      if (e.ctrlKey && e.key === 'x') { e.preventDefault(); exit(); }
    } else if (e.key === 'Escape') setMode('normal');
    else if (mode === 'normal' && !e.ctrlKey && !e.metaKey && e.key.length === 1) {
      e.preventDefault();
      if (e.key === 'i') setMode('insert');
      if (e.key === ':') setMode('command');
      if (e.key === 'd' && command === 'd') {
        const box = e.target;
        const at = text.lastIndexOf('\n', box.selectionStart - 1) + 1;
        const start = box.selectionStart === 0 ? 0 : at;
        setText(deleteLine(text, box.selectionStart)); setCommand('');
        requestAnimationFrame(() => box.setSelectionRange(start, start)); // keep the cursor on this line
      }
      else setCommand(e.key === 'd' ? 'd' : '');
    }
  };
  const submit = (e) => {
    e.preventDefault();
    const result = viCommand(command, dirty);
    setCommand(''); setMode('normal'); setMessage(result.error ?? '');
    if (result.save && !save()) return;
    if (result.quit) onClose();
  };
  return (
    <section className="border border-line p-3 font-mono text-sm">
      <p>{ui.type} {ui.path} {dirty ? '(modified)' : ''}</p>
      <textarea aria-label="Editor" autoFocus value={text} readOnly={vi && mode !== 'insert'} onKeyDown={keys}
        onChange={(e) => setText(e.target.value)} spellCheck="false" className="h-80 w-full border border-line bg-bg p-2" />
      <p>{vi ? `${mode.toUpperCase()} mode. ` : ''}{message}</p>
      {vi && mode === 'command' && (
        <form onSubmit={submit}>:<input aria-label="vi command" autoFocus value={command} onChange={(e) => setCommand(e.target.value)} className="bg-bg" /></form>
      )}
      {mode === 'confirm' && <p>Discard unsaved changes? <button className={button} onClick={onClose}>Discard</button> <button className={button} onClick={() => setMode('normal')}>Keep editing</button></p>}
      <div className="flex gap-2">
        {vi ? [['i', 'insert'], ['Esc', 'normal'], [':', 'command']].map(([label, next]) => (
          <button key={label} className={button} onClick={() => { setCommand(''); setMode(next); }}>{label}</button>
        )) : <><button className={button} onClick={save}>Save (Ctrl+O)</button><button className={button} onClick={exit}>Exit (Ctrl+X)</button></>}
      </div>
    </section>
  );
}

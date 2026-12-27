import { test, expect } from 'vitest';
import { MISSIONS, LEVELS, startMission } from './missions.js';
import { run } from '../engine/engine.js';

const play = (m, lines) => lines.reduce((a, line) => {
  const r = run(a.state, line);
  return { state: r.state, outputs: [...a.outputs, r.output] };
}, { state: startMission(m), outputs: [] });
const passes = (m, lines) => { const a = play(m, lines); return String(m.check(a.state, a.outputs)); };
const byId = (id) => MISSIONS.find((m) => m.id === id);

test('mission data is complete, with 4, 4 and 2 per level', () => {
  expect(String(new Set(MISSIONS.map((m) => m.id)).size)).toBe('10');
  expect(LEVELS.map((l) => MISSIONS.filter((m) => m.level === l).length).join()).toBe('4,4,2');
  for (const m of MISSIONS) for (const key of ['title', 'description', 'tasks', 'hint', 'solution', 'why'])
    expect(String(m[key].length > 0)).toBe('true');
});
test('no mission starts completed, and every solution completes it', () => {
  for (const m of MISSIONS) {
    expect(`${m.id} ${passes(m, [])}`).toBe(`${m.id} false`);
    expect(`${m.id} ${passes(m, m.solution)}`).toBe(`${m.id} true`);
  }
});
test('the result is checked, not the command text', () => {
  expect(passes(byId('first-file'), ['echo hi > notes.txt'])).toBe('true');
  expect(passes(byId('course-tree'), ['cd Projects', 'mkdir os', 'mkdir os/labs os/notes'])).toBe('true');
  expect(passes(byId('lock-script'), ['chmod u=rwx,g=rx,o= deploy.sh', 'ls -l deploy.sh > perms.txt'])).toBe('true');
});
test('wrong or partial work does not pass', () => {
  expect(passes(byId('make-projects'), ['mkdir projects'])).toBe('false');
  expect(passes(byId('file-away'), ['cp report.txt Documents'])).toBe('false');
  expect(passes(byId('where-am-i'), ['cd ..', 'pwd'])).toBe('false');
  expect(passes(byId('lock-script'), ['chmod 750 deploy.sh'])).toBe('false');
});
test('a reset or another mission starts from a clean filesystem', () => {
  const m = byId('first-file');
  play(m, m.solution);
  expect(String(m.check(startMission(m), []))).toBe('false');
  expect(run(startMission(byId('backup')), 'ls').output).toBe('Documents  Downloads  Projects  welcome.txt');
});

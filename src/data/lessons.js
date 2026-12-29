import text from './lessonText.js';
import { COMMANDS, createState, run, prompt } from '../engine/engine.js';

const LEVEL = { B: 'Beginner', I: 'Intermediate', A: 'Advanced' };
const SAFETY = { s: 'Safe', c: 'Caution', d: 'Dangerous' };
const COVERAGE = { F: 'Works on virtual data', P: 'Partial simulation', S: 'Scripted simulation' };
export const SETUP = ['echo banana > fruits.txt', 'echo apple >> fruits.txt', 'echo apple >> fruits.txt'];
const NOW = Date.UTC(2026, 0, 15, 10);

export const LESSONS = Object.entries(text).flatMap(([category, block]) => block.trim().split('\n').map((line) => {
  const [id, marks, explanation, use, options, first, second, mistake] = line.split('::');
  const { syntax, limit, type } = COMMANDS[id];
  return { id, category, level: LEVEL[marks[0]], safety: SAFETY[marks[1]], explanation, use, options, mistake, syntax, limit,
    coverage: COVERAGE[type ?? 'F'], examples: [first, second].map((e) => e.split(' ;; ')) };
}));
export const CATEGORIES = Object.keys(text);

// Runs an example on a fresh virtual machine, so the shown output is what the simulator does.
export function practiceState() {
  const state = SETUP.reduce((s, line) => run(s, line, NOW).state, createState());
  state.history = [];
  return state;
}
export function transcript(steps) {
  let state = practiceState();
  return steps.map((line) => {
    const before = state.pending.length || state.exited ? '>' : prompt(state);
    const result = run(state, line, NOW);
    state = result.state;
    const shown = result.ui ? `(opens the ${result.ui.type} screen)` : result.output;
    return `${before} ${line}${shown ? `\n${shown}` : ''}`;
  }).join('\n');
}

export const filterLessons = (query, category) => {
  const q = query.trim().toLowerCase();
  return LESSONS.filter((l) => (!category || l.category === category) && `${l.id} ${l.explanation} ${l.use}`.toLowerCase().includes(q));
};

import { LESSONS, CATEGORIES } from '../../data/lessons.js';
import { MISSIONS, LEVELS } from '../../data/missions.js';
import { LEVELS as QUIZ_LEVELS } from '../../data/quizQuestions.js';

export const PASS = 70;
const percent = (a, b) => (b ? Math.round((a / b) * 100) : 0);

// Retries of incorrect questions are listed, but never count towards best score or accuracy.
export function buildStats({ lessons = [], missions = [], attempts = [] }) {
  const status = new Map(lessons.map((l) => [l.id, l.status]));
  const doneMissions = new Set(missions.map((m) => m.id).filter((id) => MISSIONS.some((m) => m.id === id)));
  const ordered = [...attempts].sort((a, b) => a.completedAt - b.completedAt);
  const full = ordered.filter((a) => !a.retry);
  const sum = (key) => full.reduce((n, a) => n + a[key], 0);
  const levels = QUIZ_LEVELS.map((level) => {
    const own = full.filter((a) => a.level === level);
    return { level, count: own.length, best: own.length ? Math.max(...own.map((a) => a.percentage)) : null,
      average: percent(own.reduce((n, a) => n + a.correct, 0), own.reduce((n, a) => n + a.total, 0)) };
  });
  const completed = LESSONS.filter((l) => status.get(l.id) === 'completed').length;
  const passed = levels.filter((l) => l.best >= PASS).length;
  const next = () => {
    const lesson = LESSONS.find((l) => status.get(l.id) === 'in_progress') ?? LESSONS.find((l) => status.get(l.id) !== 'completed');
    if (lesson) return { label: `Lesson: ${lesson.id}`, to: `/learn/${lesson.id}` };
    const mission = LEVELS.flatMap((level) => MISSIONS.filter((m) => m.level === level)).find((m) => !doneMissions.has(m.id));
    if (mission) return { label: `Mission: ${mission.title}`, to: `/missions/${mission.id}` };
    const level = levels.find((l) => !(l.best >= PASS));
    return level ? { label: `Quiz: ${level.level}`, to: '/quiz' } : null;
  };
  return {
    completed, inProgress: LESSONS.filter((l) => status.get(l.id) === 'in_progress').length, status,
    missions: doneMissions.size, doneMissions, attempts: full, retries: ordered.length - full.length,
    best: full.length ? Math.max(...full.map((a) => a.percentage)) : null,
    accuracy: full.length ? percent(sum('correct'), sum('total')) : null,
    levels, overall: percent(completed + doneMissions.size + passed, LESSONS.length + MISSIONS.length + QUIZ_LEVELS.length),
    categories: CATEGORIES.map((name) => {
      const own = LESSONS.filter((l) => l.category === name);
      return { name, total: own.length, done: own.filter((l) => status.get(l.id) === 'completed').length };
    }),
    recent: [
      ...lessons.filter((l) => l.status === 'completed').map((l) => ({ at: l.completedAt, text: `Completed lesson ${l.id}` })),
      ...missions.map((m) => ({ at: m.completedAt, text: `Completed mission: ${MISSIONS.find((x) => x.id === m.id)?.title ?? m.id}` })),
      ...ordered.map((a) => ({ at: a.completedAt, text: `${a.level} quiz${a.retry ? ' retry' : ''}: ${a.correct}/${a.total}` })),
    ].sort((a, b) => b.at - a.at).slice(0, 8),
    next: next(),
  };
}

// A lesson counts when its own command ran successfully.
export const practised = (id, line, failed) => !failed && line.split('|').some((stage) => {
  const [first, second] = stage.trim().split(/\s+/);
  return first === id || (first === 'sudo' && second === id);
});

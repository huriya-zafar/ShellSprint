import { test, expect } from 'vitest';
import { buildStats, practised } from './stats.js';
import { start, reducer } from '../../data/quizLogic.js';
import { run, createState } from '../../engine/engine.js';

const attempt = (correct, completedAt, retry = false, total = 10) => ({ level: 'Beginner', correct, total, percentage: (correct / total) * 100, retry, completedAt });

test('empty progress', () => {
  const s = buildStats({});
  expect(JSON.stringify([s.completed, s.missions, s.best, s.accuracy, s.overall])).toBe('[0,0,null,null,0]');
  expect(s.next.to).toBe('/learn/pwd');
});
test('best score and accuracy ignore retries', () => {
  const s = buildStats({ attempts: [attempt(6, 2), attempt(8, 1), attempt(1, 3, true, 1)] });
  expect(JSON.stringify([s.best, s.accuracy, s.attempts.length, s.retries])).toBe('[80,70,2,1]');
});
test('lessons, missions, duplicates and recommendation', () => {
  const s = buildStats({ lessons: [{ id: 'pwd', status: 'completed', completedAt: 1 }, { id: 'ls', status: 'in_progress' }],
    missions: [{ id: 'first-file', completedAt: 2 }, { id: 'first-file', completedAt: 2 }, { id: 'unknown', completedAt: 1 }] });
  expect(JSON.stringify([s.completed, s.inProgress, s.missions])).toBe('[1,1,1]');
  expect(s.next.to).toBe('/learn/ls');
});
test('practice needs the right command to succeed', () => {
  const ok = (id, line) => String(practised(id, line, run(createState(), line).failed));
  expect(ok('ls', 'ls')).toBe('true');
  expect(ok('grep', 'cat welcome.txt | grep Try')).toBe('true');
  expect(ok('mkdir', 'sudo mkdir /x')).toBe('true');
  expect(ok('cat', 'cat nope')).toBe('false');
  expect(ok('cd', 'ls')).toBe('false');
});
test('incorrect-only retries are flagged', () => {
  const q = [{ id: 'q', answer: 0 }];
  let s = start(q);
  expect(String(s.retry)).toBe('false');
  for (const action of [{ type: 'select', option: 1 }, { type: 'ask' }, { type: 'submit' }, { type: 'retryWrong' }]) s = reducer(s, action);
  expect(String(s.retry)).toBe('true');
});

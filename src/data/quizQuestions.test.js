import { test, expect } from 'vitest';
import { QUESTIONS, LEVELS } from './quizQuestions.js';
import { start, reducer, score, unanswered, wrong } from './quizLogic.js';
import { createState, run } from '../engine/engine.js';

const level = (name) => QUESTIONS.filter((q) => q.level === name);
const answerAll = (s, pick) => s.questions.reduce((acc, q, i) => reducer(reducer(acc, { type: 'go', index: i }), { type: 'select', option: pick(q, i) }), s);
const submit = (s) => reducer(reducer(s, { type: 'ask' }), { type: 'submit' });
const right = (q) => q.answer;
const bad = (q) => (q.answer + 1) % 4;

test('three levels of 10 with unique IDs and four different options', () => {
  expect(LEVELS.map((l) => level(l).length).join()).toBe('10,10,10');
  expect(String(new Set(QUESTIONS.map((q) => q.id)).size)).toBe('30');
  expect(String(new Set(QUESTIONS.map((q) => q.prompt)).size)).toBe('30');
  for (const q of QUESTIONS) {
    expect(String(new Set(q.options).size)).toBe('4');
    expect(String(q.answer >= 0 && q.answer < 4 && Boolean(q.explanation))).toBe('true');
  }
});
test('output questions match the simulator', () => {
  for (const q of QUESTIONS.filter((item) => item.proof)) {
    let r = { state: createState() };
    for (const line of q.proof) r = run(r.state, line);
    expect(`${q.id} ${r.output}`).toBe(`${q.id} ${q.options[q.answer]}`);
  }
});
test('score and percentage', () => {
  const s = submit(answerAll(start(level('Beginner')), (q, i) => (i < 7 ? right(q) : bad(q))));
  expect(JSON.stringify(score(s))).toBe('{"right":7,"total":10,"percent":70}');
});
test('previous and next stay within the quiz', () => {
  let s = start(level('Beginner'));
  expect(String(reducer(s, { type: 'go', index: -1 }).index)).toBe('0');
  expect(String(reducer(s, { type: 'go', index: 1 }).index)).toBe('1');
  expect(String(reducer(s, { type: 'go', index: 99 }).index)).toBe('9');
});
test('cannot submit with unanswered questions, or twice', () => {
  const partial = reducer(start(level('Beginner')), { type: 'select', option: 0 });
  expect(String(submit(partial).submitted)).toBe('false');
  expect(unanswered(partial).join()).toBe('2,3,4,5,6,7,8,9,10');
  const done = submit(answerAll(start(level('Beginner')), right));
  expect(String(reducer(done, { type: 'submit' }) === done)).toBe('true');
  expect(String(reducer(done, { type: 'select', option: 3 }) === done)).toBe('true');
});
test('full retake and incorrect-only retry start clean', () => {
  const done = submit(answerAll(start(level('Challenge')), (q, i) => (i < 8 ? right(q) : bad(q))));
  const retry = reducer(done, { type: 'retryWrong' });
  expect(retry.questions.map((q) => q.id).join()).toBe('c9,c10');
  expect(String(Object.keys(retry.answers).length)).toBe('0');
  expect(String(score(submit(answerAll(retry, right))).percent)).toBe('100');
  expect(String(reducer(done, { type: 'restart', questions: level('Challenge') }).questions.length)).toBe('10');
});
test('retry does nothing when everything was correct', () => {
  const done = submit(answerAll(start(level('Intermediate')), right));
  expect(String(wrong(done).length)).toBe('0');
  expect(String(reducer(done, { type: 'retryWrong' }) === done)).toBe('true');
});

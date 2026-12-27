import { test, expect } from 'vitest';
import { LESSONS, filterLessons, transcript } from './lessons.js';
import { REQUIRED } from '../engine/catalog.js';

test('one lesson for each of the 61 commands', () => expect(LESSONS.map((l) => l.id).sort().join()).toBe([...REQUIRED].sort().join()));
test('every lesson is complete', () => {
  const fields = ['category', 'level', 'safety', 'explanation', 'use', 'options', 'mistake', 'syntax', 'limit', 'coverage'];
  const missing = LESSONS.flatMap((l) => fields.filter((f) => !l[f]).map((f) => `${l.id}.${f}`));
  expect(missing.join()).toBe('');
  expect(LESSONS.filter((l) => l.examples.length < 2).length).toBe(0);
});
test('every example runs without an error', () => {
  const bad = /not supported|not available|Permission denied|No such file|unsupported|missing|cannot|invalid|: use /;
  const failed = LESSONS.flatMap((l) => l.examples.map(transcript).filter((t) => bad.test(t)));
  expect(failed.join('\n---\n')).toBe('');
});
test('search and category filter', () => {
  expect(filterLessons('GREP', '').map((l) => l.id).join()).toContain('grep');
  expect(filterLessons('', 'Archives').length).toBe(4);
  expect(filterLessons('grep', 'Archives').length).toBe(0);
  expect(filterLessons('', '').length).toBe(61);
});

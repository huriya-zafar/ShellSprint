import { test, expect } from 'vitest';
import { messageFor, validate } from './authErrors.js';

const good = { name: 'Test', email: 'test@example.com', password: 'secret1', confirm: 'secret1' };

test('Firebase error codes become readable messages', () => {
  expect(messageFor({ code: 'auth/invalid-credential' })).toBe('Email or password is incorrect.');
  expect(messageFor({ code: 'auth/unknown' })).toContain('Something went wrong');
  expect(messageFor(undefined)).toContain('Something went wrong');
});
test('registration and login validation', () => {
  expect(validate(good, true)).toBe('');
  expect(validate({ ...good, name: ' ' }, true)).toBe('Enter your name.');
  expect(validate({ ...good, email: 'x' }, true)).toContain('valid email');
  expect(validate({ ...good, password: '123', confirm: '123' }, true)).toContain('at least 6');
  expect(validate({ ...good, confirm: 'other1' }, true)).toContain('do not match');
  expect(validate({ ...good, name: '', password: '123', confirm: '' }, false)).toBe('');
  expect(validate({ ...good, password: '' }, false)).toContain('Enter your password');
});

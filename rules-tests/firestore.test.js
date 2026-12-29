import { readFileSync } from 'node:fs';
import { test, beforeAll, afterAll, beforeEach } from 'vitest';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

let env;
beforeAll(async () => { env = await initializeTestEnvironment({ projectId: 'demo-shellsprint', firestore: { rules: readFileSync('firestore.rules', 'utf8') } }); });
afterAll(() => env?.cleanup());
beforeEach(() => env.clearFirestore());
const as = (uid) => env.authenticatedContext(uid).firestore();
const attempt = () => ({ level: 'Beginner', correct: 8, total: 10, percentage: 80, retry: false, completedAt: serverTimestamp() });

test('owners save and read; others cannot', async () => {
  await assertSucceeds(setDoc(doc(as('a'), 'users/a/quizAttempts/1'), attempt()));
  await assertSucceeds(getDoc(doc(as('a'), 'users/a/quizAttempts/1')));
  await assertFails(getDoc(doc(as('b'), 'users/a/quizAttempts/1')));
  await assertFails(setDoc(doc(as('b'), 'users/a/quizAttempts/2'), attempt()));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'users/a/quizAttempts/1')));
});
test('attempts are validated and cannot be rewritten', async () => {
  const target = doc(as('a'), 'users/a/quizAttempts/1');
  await assertFails(setDoc(target, { ...attempt(), correct: 11 }));
  await assertSucceeds(setDoc(target, attempt()));
  await assertFails(setDoc(target, attempt()));
});
test('completed lessons and missions are final', async () => {
  const lesson = doc(as('a'), 'users/a/lessons/ls');
  const done = () => ({ status: 'completed', updatedAt: serverTimestamp(), completedAt: serverTimestamp() });
  await assertSucceeds(setDoc(lesson, { status: 'in_progress', updatedAt: serverTimestamp() }));
  await assertSucceeds(setDoc(lesson, done()));
  await assertFails(setDoc(lesson, { status: 'in_progress', updatedAt: serverTimestamp() }));
  const mission = doc(as('a'), 'users/a/missions/first-file');
  await assertSucceeds(setDoc(mission, { completedAt: serverTimestamp() }));
  await assertFails(setDoc(mission, { completedAt: serverTimestamp() }));
});

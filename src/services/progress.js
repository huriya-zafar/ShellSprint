import { collection, doc, getDocsFromServer, getFirestore, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore';
import { app } from './firebase.js';

const db = app ? getFirestore(app) : null;
const ref = (uid, ...path) => doc(db, 'users', uid, ...path);

// Writes only if the current record allows it, so revisits add nothing.
const once = (target, skip, data) => runTransaction(db, async (tx) => {
  const found = await tx.get(target);
  if (!found.exists() || !skip(found.data())) tx.set(target, data);
});
export const openLesson = (uid, id) => once(ref(uid, 'lessons', id), () => true, { status: 'in_progress', updatedAt: serverTimestamp() });
export const completeLesson = (uid, id) => once(ref(uid, 'lessons', id), (d) => d.status === 'completed',
  { status: 'completed', updatedAt: serverTimestamp(), completedAt: serverTimestamp() });
export const completeMission = (uid, id) => once(ref(uid, 'missions', id), () => true, { completedAt: serverTimestamp() });
export const saveAttempt = (uid, id, data) => setDoc(ref(uid, 'quizAttempts', id), { ...data, completedAt: serverTimestamp() });

export async function loadProgress(uid) {
  const read = async (name) => (await getDocsFromServer(collection(db, 'users', uid, name))).docs.map((d) => {
    const data = d.data();
    return { ...data, id: d.id, completedAt: data.completedAt?.toMillis() ?? 0 };
  });
  const [lessons, missions, attempts] = await Promise.all(['lessons', 'missions', 'quizAttempts'].map(read));
  return { lessons, missions, attempts };
}

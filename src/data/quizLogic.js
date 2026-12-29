export const start = (questions) => ({ id: crypto.randomUUID(), retry: false, questions, index: 0, answers: {}, confirming: false, submitted: false });
export const unanswered = (s) => s.questions.flatMap((q, i) => (s.answers[q.id] === undefined ? [i + 1] : []));
export const wrong = (s) => s.questions.filter((q) => s.answers[q.id] !== q.answer);
export function score(s) {
  const total = s.questions.length;
  const right = total - wrong(s).length;
  return { right, total, percent: total ? Math.round((right / total) * 100) : 0 };
}
export function reducer(s, action) {
  if (action.type === 'restart') return start(action.questions);
  if (s.submitted) return action.type === 'retryWrong' && wrong(s).length ? { ...start(wrong(s)), retry: true } : s;
  if (action.type === 'select') return { ...s, answers: { ...s.answers, [s.questions[s.index].id]: action.option } };
  if (action.type === 'go') return { ...s, confirming: false, index: Math.max(0, Math.min(s.questions.length - 1, action.index)) };
  if (action.type === 'ask') return unanswered(s).length ? s : { ...s, confirming: true };
  if (action.type === 'cancel') return { ...s, confirming: false };
  if (action.type === 'submit' && s.confirming) return { ...s, submitted: true, confirming: false };
  return s;
}

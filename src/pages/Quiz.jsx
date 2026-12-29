import { useReducer, useState } from 'react';
import { QUESTIONS, LEVELS } from '../data/quizQuestions.js';
import { start, reducer, unanswered, score } from '../data/quizLogic.js';
import { useRecord } from '../features/progress/useRecord.js';
import { saveAttempt } from '../services/progress.js';
import QuizCard from '../components/quiz/QuizCard.jsx';
import QuizProgress from '../components/quiz/QuizProgress.jsx';
import QuizResults from '../components/quiz/QuizResults.jsx';

const button = 'border border-line px-3 py-2 disabled:border-surface';

function Attempt({ level }) {
  const all = QUESTIONS.filter((q) => q.level === level);
  const [state, dispatch] = useReducer(reducer, all, start);
  const saved = useRecord(state.id, state.submitted, (uid) => {
    const { right, total, percent } = score(state);
    return saveAttempt(uid, state.id, { level, correct: right, total, percentage: percent, retry: state.retry });
  });
  if (state.submitted) return <><p role="status" className="mb-3">{saved}</p><QuizResults state={state} onRetake={() => dispatch({ type: 'restart', questions: all })} onRetryWrong={() => dispatch({ type: 'retryWrong' })} /></>;
  const question = state.questions[state.index];
  const missing = unanswered(state);
  const go = (index) => dispatch({ type: 'go', index });
  return (
    <section>
      <QuizProgress state={state} onGo={go} />
      <QuizCard question={question} selected={state.answers[question.id]} onSelect={(option) => dispatch({ type: 'select', option })} />
      <div className="mt-4 flex flex-wrap gap-2">
        <button className={button} disabled={state.index === 0} onClick={() => go(state.index - 1)}>Previous</button>
        <button className={button} disabled={state.index === state.questions.length - 1} onClick={() => go(state.index + 1)}>Next</button>
        <button className={`${button} bg-surface`} disabled={missing.length > 0} onClick={() => dispatch({ type: 'ask' })}>Submit quiz</button>
      </div>
      {missing.length > 0 && <p className="mt-2 text-sm">To submit, answer: {missing.join(', ')}.</p>}
      {state.confirming && (
        <div role="alertdialog" aria-label="Confirm submission" className="mt-3 border border-ink p-3">
          <p>Submit your answers? You cannot change them afterwards.</p>
          <div className="mt-2 flex gap-2">
            <button className={`${button} bg-surface`} onClick={() => dispatch({ type: 'submit' })}>Yes, submit</button>
            <button className={button} onClick={() => dispatch({ type: 'cancel' })}>Keep editing</button>
          </div>
        </div>
      )}
    </section>
  );
}

export default function Quiz() {
  const [level, setLevel] = useState(null);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Quizzes</h1>
      <p className="mt-1">10 questions per level, 1 mark each. Log in to save results. Changing level starts again.</p>
      <div className="mt-4 mb-6 flex flex-wrap gap-2">
        {LEVELS.map((name) => <button key={name} aria-pressed={level === name} className={`${button} aria-pressed:border-ink aria-pressed:bg-surface`} onClick={() => setLevel(name)}>{name}</button>)}
      </div>
      {level && <Attempt key={level} level={level} />}
    </div>
  );
}

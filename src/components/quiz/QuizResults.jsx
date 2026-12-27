import { score, wrong } from '../../data/quizLogic.js';
export default function QuizResults({ state, onRetake, onRetryWrong }) {
  const { right, total, percent } = score(state);
  const missed = wrong(state).length;
  const button = 'border border-line px-3 py-2';
  return (
    <section>
      <h2 className="text-xl font-bold">Score: {right} out of {total} ({percent}%)</h2>
      <p>Correct: {right}. Incorrect: {missed}.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={`${button} bg-surface`} onClick={onRetake}>Retake quiz</button>
        {missed > 0 && <button className={button} onClick={onRetryWrong}>Retry incorrect questions</button>}
      </div>
      {missed === 0 && <p className="mt-2">Every answer was correct, so there is nothing to retry.</p>}
      <ol className="mt-4">
        {state.questions.map((q, i) => (
          <li key={q.id} className="border-t border-line py-3">
            <p className="whitespace-pre-wrap font-bold">{i + 1}. {q.prompt}</p>
            <p>{state.answers[q.id] === q.answer ? 'Correct' : 'Incorrect'}</p>
            <p className="whitespace-pre-wrap">Your answer: <code className="font-mono">{q.options[state.answers[q.id]]}</code></p>
            <p className="whitespace-pre-wrap">Correct answer: <code className="font-mono">{q.options[q.answer]}</code></p>
            <p>{q.explanation}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

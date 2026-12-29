export default function QuizProgress({ state, onGo }) {
  const answered = Object.keys(state.answers).length;
  return (
    <div>
      <p>Question {state.index + 1} of {state.questions.length}. Answered {answered}.</p>
      <div className="mt-2 flex flex-wrap gap-1">
        {state.questions.map((q, i) => (
          <button key={q.id} onClick={() => onGo(i)} aria-current={i === state.index ? 'step' : undefined}
            aria-label={`Go to question ${i + 1}${state.answers[q.id] === undefined ? ', unanswered' : ''}`}
            className={`h-9 w-9 border ${i === state.index ? 'border-ink' : 'border-line'} ${state.answers[q.id] === undefined ? '' : 'bg-line'}`}>{i + 1}</button>
        ))}
      </div>
    </div>
  );
}

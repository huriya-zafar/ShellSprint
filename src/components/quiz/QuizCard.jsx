import { TYPES } from '../../data/quizQuestions.js';
export default function QuizCard({ question, selected, onSelect }) {
  return (
    <fieldset className="mt-4 min-w-0">
      <legend className="whitespace-pre-wrap font-bold">{question.prompt}</legend>
      <p className="text-sm">{TYPES[question.type]}</p>
      {question.options.map((option, i) => (
        <label key={option} className={`mt-2 flex cursor-pointer gap-3 border p-3 ${selected === i ? 'border-ink bg-surface' : 'border-line'}`}>
          <input type="radio" name={question.id} checked={selected === i} onChange={() => onSelect(i)} className="accent-ink" />
          <span className="min-w-0 whitespace-pre-wrap break-words font-mono text-sm">{option}</span>
        </label>
      ))}
    </fieldset>
  );
}

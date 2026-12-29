export function Bar({ label, value, max, text }) {
  const width = max ? (value / max) * 100 : 0;
  return (
    <div className="mt-3">
      <div className="flex justify-between gap-3 text-sm"><span>{label}</span><span>{text ?? `${value} / ${max}`}</span></div>
      <div role="progressbar" aria-label={label} aria-valuenow={Math.round(width)} aria-valuemin="0" aria-valuemax="100" className="mt-1 h-2 border border-line">
        <div className="grow-bar h-full bg-ink" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}
export function Trend({ attempts }) {
  if (attempts.length < 2) return <p className="mt-3 text-sm">Finish at least two full quizzes to see a trend.</p>;
  const last = attempts.slice(-12);
  const x = (i) => 30 + (i * 260) / (last.length - 1);
  const y = (p) => 110 - p;
  return (
    <svg viewBox="0 0 300 125" role="img" aria-label={`Quiz percentages, oldest first: ${last.map((a) => a.percentage).join(', ')}`} className="mt-3 w-full max-w-xl">
      {[0, 50, 100].map((p) => <g key={p}><line x1="30" x2="290" y1={y(p)} y2={y(p)} stroke="#412D15" /><text x="0" y={y(p) + 3} fill="#E1DCC9" fontSize="8">{p}%</text></g>)}
      <polyline points={last.map((a, i) => `${x(i)},${y(a.percentage)}`).join(' ')} fill="none" stroke="#E1DCC9" strokeWidth="2" />
      {last.map((a, i) => <circle key={a.id} cx={x(i)} cy={y(a.percentage)} r="3" fill="#E1DCC9"><title>{`${a.level}: ${a.percentage}%`}</title></circle>)}
    </svg>
  );
}

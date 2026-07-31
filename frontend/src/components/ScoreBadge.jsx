function scoreColor(score) {
  if (score === null || score === undefined) return '#6b7280';
  if (score >= 80) return '#16a34a';
  if (score >= 50) return '#d97706';
  return '#dc2626';
}

export default function ScoreBadge({ label, score }) {
  return (
    <div className="score-badge">
      <div className="score-value" style={{ color: scoreColor(score) }}>
        {score ?? '—'}
      </div>
      <div className="score-label">{label}</div>
    </div>
  );
}

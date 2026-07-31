const severityStyles = {
  critical: { bg: '#450a0a', border: '#dc2626', text: '#fca5a5' },
  high: { bg: '#431407', border: '#ea580c', text: '#fdba74' },
  medium: { bg: '#422006', border: '#ca8a04', text: '#fde047' },
  low: { bg: '#052e16', border: '#16a34a', text: '#86efac' },
  info: { bg: '#0c1e3e', border: '#2563eb', text: '#93c5fd' },
};

export default function FindingCard({ finding }) {
  const style = severityStyles[finding.severity] || severityStyles.info;

  return (
    <div className="finding-card" style={{ borderLeftColor: style.border }}>
      <div className="finding-header">
        <span
          className="severity-pill"
          style={{ background: style.bg, color: style.text, borderColor: style.border }}
        >
          {finding.severity}
        </span>
        <span className="category-pill">{finding.category}</span>
        {finding.cwe_id && <span className="cwe-pill">{finding.cwe_id}</span>}
        {finding.line_start && (
          <span className="line-pill">
            {finding.line_end && finding.line_end !== finding.line_start
              ? `L${finding.line_start}-${finding.line_end}`
              : `L${finding.line_start}`}
          </span>
        )}
      </div>
      <h4>{finding.title}</h4>
      <p>{finding.description}</p>
      {finding.suggestion && (
        <pre className="suggestion-block">
          <code>{finding.suggestion}</code>
        </pre>
      )}
    </div>
  );
}

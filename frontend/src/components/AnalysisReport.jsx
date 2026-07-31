import ScoreBadge from './ScoreBadge.jsx';
import FindingCard from './FindingCard.jsx';
import ExportButtons from './ExportButtons.jsx';

export default function AnalysisReport({ result }) {
  if (!result) return null;

  const { analysis, findings } = result;

  if (analysis.status === 'failed') {
    return (
      <div className="analysis-report error-state">
        <h3>Analysis failed</h3>
        <p>{analysis.error_message}</p>
      </div>
    );
  }

  return (
    <div className="analysis-report">
      <div className="report-top">
        <div className="scores">
          <ScoreBadge label="Structural Quality" score={analysis.structural_score} />
          <ScoreBadge label="Security Posture" score={analysis.security_score} />
        </div>
        <ExportButtons analysisId={analysis.id} />
      </div>

      <div className="summary-block">
        <h3>Summary</h3>
        <p>{analysis.summary}</p>
      </div>

      <div className="findings-block">
        <h3>Findings ({findings.length})</h3>
        {findings.length === 0 && <p className="muted">No findings reported — nice and clean!</p>}
        <div className="findings-list">
          {findings.map((f) => (
            <FindingCard key={f.id} finding={f} />
          ))}
        </div>
      </div>
    </div>
  );
}

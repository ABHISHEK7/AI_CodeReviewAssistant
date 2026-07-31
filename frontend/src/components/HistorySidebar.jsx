export default function HistorySidebar({ items, onSelect, activeAnalysisId, loading }) {
  return (
    <aside className="history-sidebar">
      <h3>Recent Analyses</h3>
      {loading && <p className="muted">Loading...</p>}
      {!loading && items.length === 0 && <p className="muted">No analyses yet.</p>}
      <ul>
        {items.map((item) => (
          <li
            key={item.submission_id}
            className={item.analysis_id === activeAnalysisId ? 'active' : ''}
            onClick={() => item.analysis_id && onSelect(item.analysis_id)}
          >
            <div className="history-item-title">
              {item.title || `${item.language} submission #${item.submission_id}`}
            </div>
            <div className="history-item-meta">
              <span className={`status-dot status-${item.status || 'pending'}`} />
              {item.language} · {item.status || 'pending'}
              {item.security_score !== null && item.security_score !== undefined && (
                <> · sec {item.security_score}</>
              )}
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}

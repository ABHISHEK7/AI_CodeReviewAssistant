export default function AnalyzeButton({ onClick, loading, disabled }) {
  return (
    <button className="analyze-btn" onClick={onClick} disabled={disabled || loading} type="button">
      {loading ? (
        <>
          <span className="spinner" />
          Analyzing...
        </>
      ) : (
        <>⚡ Analyze Code</>
      )}
    </button>
  );
}

export default function Header() {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <div className="brand">
          <span className="brand-mark">{'</>'}</span>
          <div>
            <h1>AI Code Review &amp; Refactoring Assistant</h1>
            <p>Paste JS/PHP or link a GitHub file — get security, structure, and refactor insights.</p>
          </div>
        </div>
      </div>
    </header>
  );
}

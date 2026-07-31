export default function SourceInputBar({
  mode,
  setMode,
  language,
  setLanguage,
  title,
  setTitle,
  githubUrl,
  setGithubUrl,
}) {
  return (
    <div className="source-bar">
      <div className="mode-toggle">
        <button
          className={mode === 'paste' ? 'active' : ''}
          onClick={() => setMode('paste')}
          type="button"
        >
          Paste Code
        </button>
        <button
          className={mode === 'github' ? 'active' : ''}
          onClick={() => setMode('github')}
          type="button"
        >
          GitHub File Link
        </button>
      </div>

      <div className="source-fields">
        <input
          type="text"
          placeholder="Optional title (e.g. UserController.php)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="title-input"
        />

        <select value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="javascript">JavaScript</option>
          <option value="php">PHP</option>
        </select>

        {mode === 'github' && (
          <input
            type="text"
            placeholder="https://github.com/owner/repo/blob/main/path/to/file.js"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            className="github-input"
          />
        )}
      </div>
    </div>
  );
}

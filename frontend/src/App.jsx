import { useEffect, useState, useCallback } from 'react';
import Header from './components/Header.jsx';
import SourceInputBar from './components/SourceInputBar.jsx';
import CodeEditor from './components/CodeEditor.jsx';
import AnalyzeButton from './components/AnalyzeButton.jsx';
import AnalysisReport from './components/AnalysisReport.jsx';
import HistorySidebar from './components/HistorySidebar.jsx';
import { analyzePaste, analyzeGithubUrl, fetchHistory, fetchAnalysisDetail } from './api/client.js';

const SAMPLE_JS = `const mysql = require('mysql');

function getUser(req, res) {
  const userId = req.query.id;
  const query = "SELECT * FROM users WHERE id = " + userId;
  db.query(query, (err, results) => {
    res.send(results);
  });
}

app.get('/user', getUser);
`;

export default function App() {
  const [mode, setMode] = useState('paste');
  const [language, setLanguage] = useState('javascript');
  const [title, setTitle] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [code, setCode] = useState(SAMPLE_JS);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const items = await fetchHistory();
      setHistory(items);
    } catch (err) {
      // Non-fatal - history is a convenience panel
      console.error('Failed to load history', err);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  async function handleAnalyze() {
    setError(null);
    setLoading(true);
    setResult(null);
    try {
      const data =
        mode === 'paste'
          ? await analyzePaste({ language, code, title })
          : await analyzeGithubUrl({ githubUrl, language, title });
      setResult(data);
      loadHistory();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectHistory(analysisId) {
    setError(null);
    setResult(null);
    try {
      const data = await fetchAnalysisDetail(analysisId);
      setResult(data);
      if (data.submission) {
        setCode(data.submission.code_content);
        setLanguage(data.submission.language);
        setTitle(data.submission.title || '');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    }
  }

  const canAnalyze = mode === 'paste' ? code.trim().length > 0 : githubUrl.trim().length > 0;

  return (
    <div className="app-shell">
      <Header />
      <div className="app-body">
        <HistorySidebar
          items={history}
          loading={historyLoading}
          onSelect={handleSelectHistory}
          activeAnalysisId={result?.analysis?.id}
        />

        <main className="main-panel">
          <SourceInputBar
            mode={mode}
            setMode={setMode}
            language={language}
            setLanguage={setLanguage}
            title={title}
            setTitle={setTitle}
            githubUrl={githubUrl}
            setGithubUrl={setGithubUrl}
          />

          {mode === 'paste' && (
            <CodeEditor language={language} value={code} onChange={setCode} disabled={loading} />
          )}

          <div className="analyze-row">
            <AnalyzeButton onClick={handleAnalyze} loading={loading} disabled={!canAnalyze} />
            {error && <span className="error-text">{error}</span>}
          </div>

          {result && <AnalysisReport result={result} />}
        </main>
      </div>
    </div>
  );
}

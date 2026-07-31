import { useState } from 'react';
import { generateMarkdownReport, generatePdfReport, downloadUrlFor } from '../api/client.js';

export default function ExportButtons({ analysisId }) {
  const [loadingFormat, setLoadingFormat] = useState(null);
  const [error, setError] = useState(null);

  async function handleExport(format) {
    setError(null);
    setLoadingFormat(format);
    try {
      const generator = format === 'markdown' ? generateMarkdownReport : generatePdfReport;
      const { downloadUrl } = await generator(analysisId);
      const link = document.createElement('a');
      link.href = downloadUrlFor(downloadUrl);
      link.download = '';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoadingFormat(null);
    }
  }

  return (
    <div className="export-buttons">
      <button onClick={() => handleExport('markdown')} disabled={loadingFormat !== null} type="button">
        {loadingFormat === 'markdown' ? 'Generating...' : '⬇ Export Markdown'}
      </button>
      <button onClick={() => handleExport('pdf')} disabled={loadingFormat !== null} type="button">
        {loadingFormat === 'pdf' ? 'Generating...' : '⬇ Export PDF'}
      </button>
      {error && <span className="export-error">{error}</span>}
    </div>
  );
}

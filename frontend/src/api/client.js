import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

const client = axios.create({ baseURL });

export async function analyzePaste({ language, code, title }) {
  const { data } = await client.post('/analyze', { mode: 'paste', language, code, title });
  return data;
}

export async function analyzeGithubUrl({ githubUrl, language, title }) {
  const { data } = await client.post('/analyze', { mode: 'github', githubUrl, language, title });
  return data;
}

export async function fetchHistory() {
  const { data } = await client.get('/history');
  return data.items;
}

export async function fetchAnalysisDetail(analysisId) {
  const { data } = await client.get(`/history/${analysisId}`);
  return data;
}

export async function generateMarkdownReport(analysisId) {
  const { data } = await client.post(`/reports/${analysisId}/markdown`);
  return data;
}

export async function generatePdfReport(analysisId) {
  const { data } = await client.post(`/reports/${analysisId}/pdf`);
  return data;
}

// `path` comes back from the backend already as "/api/reports/download/<file>".
// If VITE_API_BASE_URL is set (pointing at a different host), swap the /api prefix for it;
// otherwise the path is already relative and works as-is via the Vite dev proxy.
export function downloadUrlFor(path) {
  if (!import.meta.env.VITE_API_BASE_URL) return path;
  return path.replace(/^\/api/, import.meta.env.VITE_API_BASE_URL);
}

export default client;

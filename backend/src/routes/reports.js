import { Router } from 'express';
import path from 'path';
import db from '../config/db.js';
import {
  buildMarkdownReport,
  saveMarkdownReport,
  savePdfReport,
  REPORTS_DIR,
} from '../services/exportService.js';

const router = Router();

function loadAnalysisBundle(analysisId) {
  const analysis = db.prepare('SELECT * FROM analyses WHERE id = ?').get(analysisId);
  if (!analysis) return null;
  const submission = db
    .prepare('SELECT * FROM code_submissions WHERE id = ?')
    .get(analysis.submission_id);
  const findings = db
    .prepare('SELECT * FROM findings WHERE analysis_id = ? ORDER BY sort_order ASC')
    .all(analysisId);
  return { analysis, submission, findings };
}

// POST /api/reports/:analysisId/markdown -> generates file, returns download URL
router.post('/:analysisId/markdown', (req, res, next) => {
  try {
    const bundle = loadAnalysisBundle(req.params.analysisId);
    if (!bundle) return res.status(404).json({ error: 'Analysis not found.' });

    const markdown = buildMarkdownReport(bundle);
    const { fileName } = saveMarkdownReport({ analysisId: bundle.analysis.id, markdown });

    db.prepare('INSERT INTO reports (analysis_id, format, file_path) VALUES (?, ?, ?)').run(
      bundle.analysis.id,
      'markdown',
      fileName
    );

    res.json({ downloadUrl: `/api/reports/download/${fileName}`, fileName });
  } catch (err) {
    next(err);
  }
});

// POST /api/reports/:analysisId/pdf -> generates file, returns download URL
router.post('/:analysisId/pdf', async (req, res, next) => {
  try {
    const bundle = loadAnalysisBundle(req.params.analysisId);
    if (!bundle) return res.status(404).json({ error: 'Analysis not found.' });

    const { fileName } = await savePdfReport(bundle);

    db.prepare('INSERT INTO reports (analysis_id, format, file_path) VALUES (?, ?, ?)').run(
      bundle.analysis.id,
      'pdf',
      fileName
    );

    res.json({ downloadUrl: `/api/reports/download/${fileName}`, fileName });
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/download/:fileName -> streams the previously generated file
router.get('/download/:fileName', (req, res) => {
  // Guard against path traversal - only allow bare file names we generated ourselves.
  const fileName = path.basename(req.params.fileName);
  const filePath = path.join(REPORTS_DIR, fileName);
  res.download(filePath, fileName, (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({ error: 'Report file not found.' });
    }
  });
});

export default router;

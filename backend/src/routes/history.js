import { Router } from 'express';
import db from '../config/db.js';

const router = Router();

// GET /api/history - list recent submissions with their latest analysis status/scores
router.get('/', (req, res, next) => {
  try {
    const rows = db
      .prepare(
        `
      SELECT
        s.id AS submission_id, s.title, s.language, s.source_type, s.source_ref, s.created_at,
        a.id AS analysis_id, a.status, a.structural_score, a.security_score, a.completed_at
      FROM code_submissions s
      LEFT JOIN analyses a ON a.id = (
        SELECT id FROM analyses WHERE submission_id = s.id ORDER BY created_at DESC LIMIT 1
      )
      ORDER BY s.created_at DESC
      LIMIT 100
    `
      )
      .all();

    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/history/:analysisId - full detail for one analysis
router.get('/:analysisId', (req, res, next) => {
  try {
    const analysis = db.prepare('SELECT * FROM analyses WHERE id = ?').get(req.params.analysisId);
    if (!analysis) return res.status(404).json({ error: 'Analysis not found.' });

    const submission = db
      .prepare('SELECT * FROM code_submissions WHERE id = ?')
      .get(analysis.submission_id);
    const findings = db
      .prepare('SELECT * FROM findings WHERE analysis_id = ? ORDER BY sort_order ASC')
      .all(analysis.id);

    res.json({ submission, analysis, findings });
  } catch (err) {
    next(err);
  }
});

export default router;

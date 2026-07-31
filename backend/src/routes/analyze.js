import { Router } from 'express';
import db from '../config/db.js';
import { analyzeCode } from '../services/llmService.js';
import { fetchGithubFile, detectLanguageFromPath } from '../services/githubService.js';

const router = Router();

const MAX_CODE_LENGTH = 60_000; // characters

/**
 * POST /api/analyze
 * Body (paste mode):  { mode: 'paste', language, code, title? }
 * Body (github mode): { mode: 'github', githubUrl, language?, title? }
 *
 * Creates a code_submissions row, calls the LLM, persists the analysis +
 * findings, and returns the full structured result.
 */
router.post('/', async (req, res, next) => {
  try {
    const { mode = 'paste', language, code, githubUrl, title } = req.body;

    let finalCode = code;
    let finalLanguage = language;
    let sourceType = 'paste';
    let sourceRef = null;

    if (mode === 'github') {
      if (!githubUrl) {
        return res.status(400).json({ error: 'githubUrl is required in github mode.' });
      }
      const { rawUrl, content } = await fetchGithubFile(githubUrl);
      finalCode = content;
      finalLanguage = language || detectLanguageFromPath(githubUrl) || detectLanguageFromPath(rawUrl);
      sourceType = 'github_url';
      sourceRef = githubUrl;

      if (!finalLanguage) {
        return res.status(400).json({
          error: 'Could not detect language from the GitHub file extension. Please specify language explicitly.',
        });
      }
    }

    if (!finalCode || !finalCode.trim()) {
      return res.status(400).json({ error: 'No code content provided.' });
    }
    if (!['javascript', 'php'].includes(finalLanguage)) {
      return res.status(400).json({ error: 'language must be "javascript" or "php".' });
    }
    if (finalCode.length > MAX_CODE_LENGTH) {
      return res.status(400).json({ error: `Code exceeds max length of ${MAX_CODE_LENGTH} characters.` });
    }

    // 1. Persist the submission
    const insertSubmission = db.prepare(`
      INSERT INTO code_submissions (title, language, source_type, source_ref, code_content)
      VALUES (@title, @language, @sourceType, @sourceRef, @code)
    `);
    const submissionResult = insertSubmission.run({
      title: title || null,
      language: finalLanguage,
      sourceType,
      sourceRef,
      code: finalCode,
    });
    const submissionId = submissionResult.lastInsertRowid;

    // 2. Create a pending analysis row
    const insertAnalysis = db.prepare(`
      INSERT INTO analyses (submission_id, model, status)
      VALUES (?, ?, 'pending')
    `);
    const analysisResult = insertAnalysis.run(submissionId, process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5');
    const analysisId = analysisResult.lastInsertRowid;

    try {
      // 3. Call the LLM
      const { parsed, raw, model } = await analyzeCode({
        language: finalLanguage,
        code: finalCode,
        fileName: sourceRef,
      });

      // 4. Persist results
      const updateAnalysis = db.prepare(`
        UPDATE analyses
        SET status = 'completed', summary = ?, raw_response = ?, structural_score = ?,
            security_score = ?, model = ?, completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `);
      updateAnalysis.run(
        parsed.summary || null,
        raw,
        parsed.structural_score ?? null,
        parsed.security_score ?? null,
        model,
        analysisId
      );

      const insertFinding = db.prepare(`
        INSERT INTO findings (analysis_id, category, severity, title, description, line_start, line_end, suggestion, cwe_id, sort_order)
        VALUES (@analysisId, @category, @severity, @title, @description, @lineStart, @lineEnd, @suggestion, @cweId, @sortOrder)
      `);
      const findings = Array.isArray(parsed.findings) ? parsed.findings : [];
      const insertMany = db.transaction((items) => {
        items.forEach((f, idx) => {
          insertFinding.run({
            analysisId,
            category: f.category || 'structural',
            severity: f.severity || 'info',
            title: f.title || 'Untitled finding',
            description: f.description || '',
            lineStart: f.line_start ?? null,
            lineEnd: f.line_end ?? null,
            suggestion: f.suggestion || null,
            cweId: f.cwe_id || null,
            sortOrder: idx,
          });
        });
      });
      insertMany(findings);

      // 5. Return full result
      const fullAnalysis = db.prepare('SELECT * FROM analyses WHERE id = ?').get(analysisId);
      const fullFindings = db
        .prepare('SELECT * FROM findings WHERE analysis_id = ? ORDER BY sort_order ASC')
        .all(analysisId);
      const submission = db.prepare('SELECT * FROM code_submissions WHERE id = ?').get(submissionId);

      res.status(201).json({ submission, analysis: fullAnalysis, findings: fullFindings });
    } catch (llmErr) {
      db.prepare(`UPDATE analyses SET status = 'failed', error_message = ? WHERE id = ?`).run(
        llmErr.message,
        analysisId
      );
      throw llmErr;
    }
  } catch (err) {
    next(err);
  }
});

export default router;

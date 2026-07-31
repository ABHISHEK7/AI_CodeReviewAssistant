-- Optional sample data for local development/testing.
-- Run manually against the SQLite DB if you want to see the UI populated:
--   sqlite3 backend/data/code_review.db < database/seed.sql

INSERT INTO code_submissions (title, language, source_type, code_content)
VALUES (
  'Sample: vulnerable user lookup',
  'javascript',
  'paste',
  'function getUser(req, res) {
  const userId = req.query.id;
  const query = "SELECT * FROM users WHERE id = " + userId;
  db.query(query, (err, results) => { res.send(results); });
}'
);

INSERT INTO analyses (submission_id, model, status, summary, structural_score, security_score, completed_at)
VALUES (
  1,
  'claude-sonnet-4-5',
  'completed',
  'The handler builds a SQL query via string concatenation of unsanitized user input, creating a critical SQL injection vulnerability. Error handling is also missing.',
  55,
  20,
  CURRENT_TIMESTAMP
);

INSERT INTO findings (analysis_id, category, severity, title, description, line_start, line_end, suggestion, cwe_id, sort_order)
VALUES (
  1,
  'security',
  'critical',
  'SQL Injection via string concatenation',
  'The `userId` query parameter is concatenated directly into a SQL string without sanitization or parameterization, allowing an attacker to inject arbitrary SQL.',
  3,
  4,
  'const query = "SELECT * FROM users WHERE id = ?";\ndb.query(query, [userId], (err, results) => { res.send(results); });',
  'CWE-89',
  0
);

INSERT INTO findings (analysis_id, category, severity, title, description, line_start, line_end, suggestion, cwe_id, sort_order)
VALUES (
  1,
  'structural',
  'medium',
  'Missing error handling',
  'The database callback ignores the `err` argument, so failed queries will silently attempt to send undefined results to the client instead of returning a proper error response.',
  4,
  4,
  'db.query(query, [userId], (err, results) => {\n  if (err) return res.status(500).json({ error: "Internal error" });\n  res.json(results);\n});',
  null,
  1
);

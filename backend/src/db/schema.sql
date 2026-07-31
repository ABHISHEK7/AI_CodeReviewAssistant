-- AI-Assisted Automated Code Review & Refactoring Assistant
-- Database schema (SQLite)

PRAGMA foreign_keys = ON;

-- A single submitted piece of code (pasted snippet or fetched from a GitHub file URL)
CREATE TABLE IF NOT EXISTS code_submissions (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    title           TEXT,                          -- optional user-given label
    language        TEXT NOT NULL CHECK (language IN ('javascript', 'php')),
    source_type     TEXT NOT NULL CHECK (source_type IN ('paste', 'github_url')) DEFAULT 'paste',
    source_ref      TEXT,                          -- GitHub URL if source_type = github_url
    code_content    TEXT NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Result of running an AI analysis pass against a submission
CREATE TABLE IF NOT EXISTS analyses (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    submission_id       INTEGER NOT NULL REFERENCES code_submissions(id) ON DELETE CASCADE,
    model               TEXT NOT NULL,             -- LLM model used
    status              TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed')) DEFAULT 'pending',
    summary             TEXT,                      -- short natural-language summary
    raw_response        TEXT,                      -- full raw LLM JSON response (for audit/debug)
    structural_score    INTEGER,                   -- 0-100 code quality score
    security_score      INTEGER,                   -- 0-100 security score
    error_message       TEXT,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at        DATETIME
);

-- Individual findings extracted from an analysis (one row per issue/suggestion)
CREATE TABLE IF NOT EXISTS findings (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    analysis_id     INTEGER NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    category        TEXT NOT NULL CHECK (category IN ('security', 'structural', 'refactor', 'performance', 'style')),
    severity        TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low', 'info')) DEFAULT 'info',
    title           TEXT NOT NULL,
    description     TEXT NOT NULL,
    line_start      INTEGER,
    line_end        INTEGER,
    suggestion      TEXT,                          -- proposed fix / refactor snippet
    cwe_id          TEXT,                           -- e.g. CWE-89 for SQL injection, if applicable
    sort_order      INTEGER DEFAULT 0
);

-- Exported report files (markdown/pdf) generated from an analysis
CREATE TABLE IF NOT EXISTS reports (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    analysis_id     INTEGER NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    format          TEXT NOT NULL CHECK (format IN ('markdown', 'pdf')),
    file_path       TEXT NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analyses_submission ON analyses(submission_id);
CREATE INDEX IF NOT EXISTS idx_findings_analysis ON findings(analysis_id);
CREATE INDEX IF NOT EXISTS idx_reports_analysis ON reports(analysis_id);
CREATE INDEX IF NOT EXISTS idx_submissions_created ON code_submissions(created_at);

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PDFDocument from 'pdfkit';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORTS_DIR = path.resolve(
  __dirname,
  '../../',
  process.env.REPORTS_DIR || './data/reports'
);

fs.mkdirSync(REPORTS_DIR, { recursive: true });

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

function sortFindings(findings) {
  return [...findings].sort(
    (a, b) => (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9)
  );
}

/**
 * Builds a Markdown report string from an analysis + its findings.
 */
export function buildMarkdownReport({ submission, analysis, findings }) {
  const sorted = sortFindings(findings);
  const lines = [];

  lines.push(`# Code Review Report`);
  lines.push('');
  lines.push(`**Submission:** ${submission.title || `Submission #${submission.id}`}`);
  lines.push(`**Language:** ${submission.language}`);
  lines.push(`**Analyzed:** ${analysis.completed_at || analysis.created_at}`);
  lines.push(`**Model:** ${analysis.model}`);
  lines.push('');
  lines.push(`## Summary`);
  lines.push('');
  lines.push(analysis.summary || '_No summary available._');
  lines.push('');
  lines.push(`| Metric | Score |`);
  lines.push(`|---|---|`);
  lines.push(`| Structural Quality | ${analysis.structural_score ?? 'N/A'} / 100 |`);
  lines.push(`| Security Posture | ${analysis.security_score ?? 'N/A'} / 100 |`);
  lines.push('');
  lines.push(`## Findings (${sorted.length})`);
  lines.push('');

  if (sorted.length === 0) {
    lines.push('_No findings reported._');
  }

  for (const f of sorted) {
    lines.push(`### [${f.severity.toUpperCase()}] ${f.title}`);
    lines.push('');
    lines.push(`- **Category:** ${f.category}`);
    if (f.cwe_id) lines.push(`- **CWE:** ${f.cwe_id}`);
    if (f.line_start) {
      const lineRef =
        f.line_end && f.line_end !== f.line_start
          ? `Lines ${f.line_start}-${f.line_end}`
          : `Line ${f.line_start}`;
      lines.push(`- **Location:** ${lineRef}`);
    }
    lines.push('');
    lines.push(f.description);
    lines.push('');
    if (f.suggestion) {
      lines.push('**Suggested fix:**');
      lines.push('');
      lines.push('```');
      lines.push(f.suggestion);
      lines.push('```');
      lines.push('');
    }
    lines.push('---');
    lines.push('');
  }

  lines.push('## Original Code');
  lines.push('');
  lines.push('```' + submission.language);
  lines.push(submission.code_content);
  lines.push('```');

  return lines.join('\n');
}

export function saveMarkdownReport({ analysisId, markdown }) {
  const fileName = `analysis-${analysisId}-${Date.now()}.md`;
  const filePath = path.join(REPORTS_DIR, fileName);
  fs.writeFileSync(filePath, markdown, 'utf-8');
  return { fileName, filePath };
}

/**
 * Renders a PDF report directly from the analysis/findings data (not from the
 * markdown string) so we have full control over layout via pdfkit.
 */
export function savePdfReport({ submission, analysis, findings }) {
  const sorted = sortFindings(findings);
  const fileName = `analysis-${analysis.id}-${Date.now()}.pdf`;
  const filePath = path.join(REPORTS_DIR, fileName);

  const doc = new PDFDocument({ margin: 50 });
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);

  const severityColors = {
    critical: '#b91c1c',
    high: '#c2410c',
    medium: '#a16207',
    low: '#15803d',
    info: '#1d4ed8',
  };

  doc.fontSize(20).fillColor('#111827').text('Code Review Report', { underline: false });
  doc.moveDown(0.5);
  doc.fontSize(10).fillColor('#374151');
  doc.text(`Submission: ${submission.title || `Submission #${submission.id}`}`);
  doc.text(`Language: ${submission.language}`);
  doc.text(`Model: ${analysis.model}`);
  doc.text(`Analyzed: ${analysis.completed_at || analysis.created_at}`);
  doc.moveDown();

  doc.fontSize(14).fillColor('#111827').text('Summary');
  doc.fontSize(10).fillColor('#374151').text(analysis.summary || 'No summary available.');
  doc.moveDown(0.5);
  doc
    .fontSize(10)
    .fillColor('#111827')
    .text(
      `Structural Quality: ${analysis.structural_score ?? 'N/A'} / 100    ` +
        `Security Posture: ${analysis.security_score ?? 'N/A'} / 100`
    );
  doc.moveDown();

  doc.fontSize(14).fillColor('#111827').text(`Findings (${sorted.length})`);
  doc.moveDown(0.5);

  if (sorted.length === 0) {
    doc.fontSize(10).fillColor('#374151').text('No findings reported.');
  }

  for (const f of sorted) {
    doc
      .fontSize(11)
      .fillColor(severityColors[f.severity] || '#111827')
      .text(`[${f.severity.toUpperCase()}] ${f.title}`, { continued: false });

    doc.fontSize(9).fillColor('#4b5563');
    const metaParts = [`Category: ${f.category}`];
    if (f.cwe_id) metaParts.push(`CWE: ${f.cwe_id}`);
    if (f.line_start) {
      metaParts.push(
        f.line_end && f.line_end !== f.line_start
          ? `Lines ${f.line_start}-${f.line_end}`
          : `Line ${f.line_start}`
      );
    }
    doc.text(metaParts.join('  |  '));
    doc.moveDown(0.2);

    doc.fontSize(10).fillColor('#1f2937').text(f.description);

    if (f.suggestion) {
      doc.moveDown(0.2);
      doc.fontSize(9).fillColor('#111827').text('Suggested fix:', { italics: true });
      doc.font('Courier').fontSize(8).fillColor('#111827').text(f.suggestion);
      doc.font('Helvetica');
    }
    doc.moveDown();
  }

  doc.addPage();
  doc.fontSize(14).fillColor('#111827').text('Original Code');
  doc.moveDown(0.3);
  doc.font('Courier').fontSize(8).fillColor('#111827').text(submission.code_content);
  doc.font('Helvetica');

  doc.end();

  return new Promise((resolve, reject) => {
    stream.on('finish', () => resolve({ fileName, filePath }));
    stream.on('error', reject);
  });
}

export { REPORTS_DIR };

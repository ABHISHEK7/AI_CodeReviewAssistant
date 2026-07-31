import fetch from 'node-fetch';

/**
 * Accepts a GitHub file URL in either of these forms:
 *   https://github.com/{owner}/{repo}/blob/{branch}/{path}
 *   https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}
 * and returns the raw file content as a string.
 */
export async function fetchGithubFile(url) {
  const rawUrl = toRawUrl(url);

  const headers = { 'User-Agent': 'ai-code-review-assistant' };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(rawUrl, { headers });
  if (!res.ok) {
    throw new Error(`Failed to fetch file from GitHub (status ${res.status}): ${rawUrl}`);
  }

  const content = await res.text();
  if (content.length > 200_000) {
    throw new Error('File is too large to analyze (over 200KB).');
  }

  return { rawUrl, content };
}

function toRawUrl(url) {
  const parsed = new URL(url);

  if (parsed.hostname === 'raw.githubusercontent.com') {
    return url;
  }

  if (parsed.hostname === 'github.com') {
    // /{owner}/{repo}/blob/{branch}/{path...}
    const parts = parsed.pathname.split('/').filter(Boolean);
    const blobIdx = parts.indexOf('blob');
    if (blobIdx === -1 || parts.length < blobIdx + 2) {
      throw new Error('Unrecognized GitHub file URL format. Expected a .../blob/... link.');
    }
    const owner = parts[0];
    const repo = parts[1];
    const branch = parts[blobIdx + 1];
    const filePath = parts.slice(blobIdx + 2).join('/');
    return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}`;
  }

  throw new Error('URL must be a github.com or raw.githubusercontent.com file link.');
}

export function detectLanguageFromPath(pathOrUrl) {
  if (/\.php$/i.test(pathOrUrl)) return 'php';
  if (/\.(js|jsx|mjs|cjs|ts|tsx)$/i.test(pathOrUrl)) return 'javascript';
  return null;
}

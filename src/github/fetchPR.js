const GITHUB_API = 'https://api.github.com';
const DEFAULT_FILE_LIMIT = 50;

/**
 * Parse a GitHub PR URL into owner, repo, and pull number.
 * Supports: github.com/owner/repo/pull/123
 */
export function parsePRUrl(url) {
  const match = url.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
  if (!match) throw new Error('Invalid PR URL. Expected format: https://github.com/owner/repo/pull/123');
  return { owner: match[1], repo: match[2], number: parseInt(match[3], 10) };
}

async function ghFetch(path, token) {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'smart-code-reviewer',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${GITHUB_API}${path}`, { headers });

  if (res.status === 404) throw Object.assign(new Error('PR or repository not found. Check the URL and token permissions.'), { status: 404 });
  if (res.status === 401 || res.status === 403) throw Object.assign(new Error('Invalid or insufficient GitHub token. Ensure it has repo access.'), { status: res.status });
  if (res.status === 429) throw Object.assign(new Error('GitHub rate limit exceeded. Wait a moment and try again.'), { status: 429 });
  if (!res.ok) throw Object.assign(new Error(`GitHub API error: ${res.status}`), { status: res.status });

  return res.json();
}

async function fetchAllPages(path, token, limit) {
  const items = [];
  let page = 1;
  while (items.length < limit) {
    const perPage = Math.min(100, limit - items.length);
    const separator = path.includes('?') ? '&' : '?';
    const data = await ghFetch(`${path}${separator}per_page=${perPage}&page=${page}`, token);
    if (!data.length) break;
    items.push(...data);
    if (data.length < perPage) break;
    page++;
  }
  return items;
}

/**
 * Fetch full PR data: metadata, commits, and changed files with content.
 */
export async function fetchPRData(prUrl, githubToken, fullReview = false) {
  const { owner, repo, number } = parsePRUrl(prUrl);
  const fileLimit = fullReview ? Infinity : DEFAULT_FILE_LIMIT;

  // Fetch PR metadata, commits, and files in parallel
  const [pr, commits, files] = await Promise.all([
    ghFetch(`/repos/${owner}/${repo}/pulls/${number}`, githubToken),
    fetchAllPages(`/repos/${owner}/${repo}/pulls/${number}/commits`, githubToken, 250),
    fetchAllPages(`/repos/${owner}/${repo}/pulls/${number}/files`, githubToken, fileLimit),
  ]);

  // Fetch full file content for each changed file (in parallel, batched)
  const filesWithContent = await Promise.all(
    files.map(async (file) => {
      let content = null;
      // Only fetch content for files that exist (not deleted) and aren't binary
      if (file.status !== 'removed' && !file.filename.match(/\.(png|jpg|jpeg|gif|ico|svg|woff|ttf|eot|pdf|zip|gz|tar|lock)$/i)) {
        try {
          const ref = pr.head.sha;
          const data = await ghFetch(`/repos/${owner}/${repo}/contents/${encodeURIComponent(file.filename)}?ref=${ref}`, githubToken);
          if (data.content && data.encoding === 'base64') {
            content = Buffer.from(data.content, 'base64').toString('utf-8');
          }
        } catch {
          // If we can't fetch content, proceed with patch only
        }
      }
      return {
        filename: file.filename,
        status: file.status, // added, modified, removed, renamed
        additions: file.additions,
        deletions: file.deletions,
        changes: file.changes,
        patch: file.patch || null,
        content,
      };
    })
  );

  return {
    title: pr.title,
    description: pr.body || '',
    baseBranch: pr.base.ref,
    headBranch: pr.head.ref,
    commits: commits.map(c => c.commit.message),
    totalFiles: pr.changed_files,
    filesReviewed: filesWithContent.length,
    files: filesWithContent,
  };
}

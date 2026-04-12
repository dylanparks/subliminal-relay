/**
 * github.ts — Subliminal Relay
 *
 * GitHub Git Tree API integration for pushing token files as a single atomic commit.
 * Uses the raw fetch API — no Octokit dependency.
 *
 * PAT is stored in localStorage and only ever sent to api.github.com.
 */

import { GitHubConfig } from '../../types';

// ─── Public types ─────────────────────────────────────────────────────────────

export type FileStatus =
  | { fileName: string; state: 'pending' }
  | { fileName: string; state: 'pushing' }
  | { fileName: string; state: 'done' }
  | { fileName: string; state: 'error'; error: string };

export interface PushResult {
  success: boolean;
  commitUrl?: string;
  error?: string;
}

// ─── localStorage helpers ─────────────────────────────────────────────────────

const CONFIG_KEY = 'subliminal-relay:github-config';

export function loadConfig(): Partial<GitHubConfig> {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    return raw ? (JSON.parse(raw) as Partial<GitHubConfig>) : {};
  } catch {
    return {};
  }
}

export function saveConfig(config: GitHubConfig): void {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

export function clearConfig(): void {
  localStorage.removeItem(CONFIG_KEY);
}

// ─── Internal fetch helper ────────────────────────────────────────────────────

class GitHubApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'GitHubApiError';
  }
}

/**
 * Encode a user-supplied path segment so it cannot inject additional path
 * components into a GitHub API URL.
 */
function encodeSegment(s: string): string {
  return encodeURIComponent(s);
}

/**
 * Validate a basePath string. Rejects paths containing ".." segments to
 * prevent writing files outside the intended directory in the repo.
 * Returns an error string if invalid, null if safe.
 */
export function validateBasePath(basePath: string): string | null {
  const parts = basePath.replace(/\\/g, '/').split('/');
  if (parts.some(p => p === '..')) {
    return 'Base path must not contain ".." segments.';
  }
  return null;
}

async function ghFetch(
  url: string,
  pat: string,
  options: RequestInit = {},
): Promise<Response> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${pat}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    let msg = `GitHub API error ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) msg = body.message;
    } catch { /* ignore */ }

    switch (res.status) {
      case 401: throw new GitHubApiError(401, 'Invalid PAT or insufficient permissions. Check your token.');
      case 403: throw new GitHubApiError(403, 'PAT lacks required scope. Enable the "repo" scope (or "public_repo" for public repos).');
      case 404: throw new GitHubApiError(404, 'Repository or branch not found. Check owner, repo, and branch name.');
      case 409: throw new GitHubApiError(409, 'Conflict — branch was updated concurrently. Re-scan and try again.');
      case 422: throw new GitHubApiError(422, `Unprocessable request — check your base path format. (${msg})`);
      default:  throw new GitHubApiError(res.status, msg);
    }
  }

  return res;
}

// ─── Config validation ────────────────────────────────────────────────────────

/**
 * Validates that the PAT can reach the target branch.
 * Returns null on success or a human-readable error string.
 */
export async function validateConfig(config: GitHubConfig): Promise<string | null> {
  const { pat, owner, repo, branch, basePath } = config;
  if (!pat || !owner || !repo || !branch) return 'All fields are required.';

  const basePathError = validateBasePath(basePath);
  if (basePathError) return basePathError;

  try {
    await ghFetch(
      `https://api.github.com/repos/${encodeSegment(owner)}/${encodeSegment(repo)}/branches/${encodeSegment(branch)}`,
      pat,
    );
    return null;
  } catch (err) {
    if (err instanceof GitHubApiError) return err.message;
    if (err instanceof Error && err.message.includes('fetch'))
      return 'Network error — check your internet connection.';
    return 'Unknown error during validation.';
  }
}

// ─── Push ─────────────────────────────────────────────────────────────────────

/**
 * Pushes all token files to GitHub as a single atomic commit using the Git Tree API.
 *
 * Sequence:
 *   1. GET  ref         → current HEAD commit SHA
 *   2. GET  commit      → base tree SHA
 *   3. POST tree        → new tree with all file blobs inline
 *   4. POST commit      → new commit object
 *   5. PATCH ref        → advance branch pointer
 */
export async function pushToGitHub(
  config: GitHubConfig,
  files: Array<{ fileName: string; content: string }>,
  onProgress: (statuses: FileStatus[]) => void,
): Promise<PushResult> {
  const { pat, owner, repo, branch, basePath } = config;

  // Reject traversal attempts before any network call
  const basePathError = validateBasePath(basePath);
  if (basePathError) return { success: false, error: basePathError };

  const base = `https://api.github.com/repos/${encodeSegment(owner)}/${encodeSegment(repo)}`;

  // Normalize basePath — strip leading/trailing slashes
  const normalizedBase = basePath.replace(/\\/g, '/').replace(/^\/|\/$/g, '');
  const fullPath = (fileName: string) =>
    normalizedBase ? `${normalizedBase}/${fileName}` : fileName;

  // Set all files to pending
  onProgress(files.map(f => ({ fileName: f.fileName, state: 'pending' })));

  try {
    // Step 1 — get current HEAD SHA
    const refRes = await ghFetch(`${base}/git/ref/heads/${encodeSegment(branch)}`, pat);
    const refData = await refRes.json();
    const currentCommitSha: string = refData.object.sha;

    // Step 2 — get base tree SHA from the commit
    const commitRes = await ghFetch(`${base}/git/commits/${currentCommitSha}`, pat);
    const commitData = await commitRes.json();
    const baseTreeSha: string = commitData.tree.sha;

    // Signal all files moving to pushing state
    onProgress(files.map(f => ({ fileName: f.fileName, state: 'pushing' })));

    // Step 3 — create new tree with all files inline
    const tree = files.map(f => ({
      path: fullPath(f.fileName),
      mode: '100644',
      type: 'blob',
      content: f.content,
    }));

    const treeRes = await ghFetch(`${base}/git/trees`, pat, {
      method: 'POST',
      body: JSON.stringify({ base_tree: baseTreeSha, tree }),
    });
    const treeData = await treeRes.json();
    const newTreeSha: string = treeData.sha;

    // Step 4 — create commit
    const now = new Date().toISOString();
    const commitMessage = `chore(tokens): update design tokens via Subliminal Relay\n\n${files.length} file${files.length !== 1 ? 's' : ''} updated — ${now}`;

    const newCommitRes = await ghFetch(`${base}/git/commits`, pat, {
      method: 'POST',
      body: JSON.stringify({
        message: commitMessage,
        tree: newTreeSha,
        parents: [currentCommitSha],
      }),
    });
    const newCommitData = await newCommitRes.json();
    const newCommitSha: string = newCommitData.sha;

    // Step 5 — advance branch pointer
    await ghFetch(`${base}/git/refs/heads/${encodeSegment(branch)}`, pat, {
      method: 'PATCH',
      body: JSON.stringify({ sha: newCommitSha }),
    });

    // All done
    onProgress(files.map(f => ({ fileName: f.fileName, state: 'done' })));

    return {
      success: true,
      commitUrl: `https://github.com/${owner}/${repo}/commit/${newCommitSha}`,
    };
  } catch (err) {
    const message =
      err instanceof GitHubApiError
        ? err.message
        : err instanceof Error
          ? `Network error: ${err.message}`
          : 'Unknown error during push.';

    onProgress(files.map(f => ({ fileName: f.fileName, state: 'error', error: message })));
    return { success: false, error: message };
  }
}

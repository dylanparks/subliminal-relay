import { GitHubConfig, SubliminalTokenExport } from '../../types';
import { collectionRows, countTokens, exportFiles } from './tokenFiles';

const GITHUB_API = 'https://api.github.com';

function headers(token: string, accept = 'application/vnd.github+json') {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    Accept: accept,
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function failure(res: Response, what: string): Promise<Error> {
  const err = await res.json().catch(() => ({}));
  return new Error(`${what} (${res.status}): ${err.message || res.statusText}`);
}

/**
 * Where the files live in the repo. Earlier versions treated this setting as the path of one JSON
 * file ("tokens/subliminal.json"); a saved value of that shape is read as its folder.
 */
export function targetFolder(filePath: string): string {
  const trimmed = filePath.trim().replace(/^\/+|\/+$/g, '');
  return trimmed.endsWith('.json') ? trimmed.split('/').slice(0, -1).join('/') : trimmed;
}

const repoPath = (folder: string, fileName: string) => (folder ? `${folder}/${fileName}` : fileName);

/**
 * How many tokens each collection already holds in the repo, read from the first file of each
 * collection (modes share a count). `null` means the file isn't in the repo yet. This is what the
 * Sync screen's +/- badges compare against.
 */
export async function fetchRemoteCounts(
  config: GitHubConfig,
  tokens: SubliminalTokenExport,
): Promise<Record<string, number | null>> {
  const folder = targetFolder(config.filePath);
  const counts: Record<string, number | null> = {};

  await Promise.all(
    collectionRows(tokens).map(async (row) => {
      const res = await fetch(
        `${GITHUB_API}/repos/${config.owner}/${config.repo}/contents/${repoPath(folder, row.fileNames[0])}?ref=${encodeURIComponent(config.branch)}`,
        { headers: headers(config.token, 'application/vnd.github.raw+json') },
      );
      if (res.status === 404) {
        counts[row.name] = null;
        return;
      }
      if (!res.ok) throw await failure(res, 'Could not read the repository');
      try {
        counts[row.name] = countTokens(JSON.parse(await res.text()));
      } catch {
        counts[row.name] = null; // present but not token JSON — treat as not synced
      }
    }),
  );

  return counts;
}

/**
 * Commits every export file to the branch in one commit, through the Git data API (blobs → tree →
 * commit → ref) so the per-collection files land together. Resolves `false` when the result is
 * identical to what the branch already holds, in which case nothing is committed.
 */
export async function syncToGitHub(
  config: GitHubConfig,
  tokens: SubliminalTokenExport,
): Promise<boolean> {
  const { token, owner, repo, branch } = config;
  const base = `${GITHUB_API}/repos/${owner}/${repo}`;
  const h = headers(token);
  const folder = targetFolder(config.filePath);

  const refRes = await fetch(`${base}/git/ref/heads/${encodeURIComponent(branch)}`, { headers: h });
  if (!refRes.ok) throw await failure(refRes, `Could not find branch "${branch}"`);
  const headSha: string = (await refRes.json()).object.sha;

  const commitRes = await fetch(`${base}/git/commits/${headSha}`, { headers: h });
  if (!commitRes.ok) throw await failure(commitRes, 'Could not read the branch');
  const baseTreeSha: string = (await commitRes.json()).tree.sha;

  const tree: { path: string; mode: '100644'; type: 'blob'; sha: string }[] = [];
  for (const [fileName, content] of Object.entries(exportFiles(tokens))) {
    const blobRes = await fetch(`${base}/git/blobs`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify({ content, encoding: 'utf-8' }),
    });
    if (!blobRes.ok) throw await failure(blobRes, `Failed to upload ${fileName}`);
    tree.push({ path: repoPath(folder, fileName), mode: '100644', type: 'blob', sha: (await blobRes.json()).sha });
  }

  const treeRes = await fetch(`${base}/git/trees`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({ base_tree: baseTreeSha, tree }),
  });
  if (!treeRes.ok) throw await failure(treeRes, 'Failed to build the commit');
  const newTreeSha: string = (await treeRes.json()).sha;

  if (newTreeSha === baseTreeSha) return false;

  const newCommitRes = await fetch(`${base}/git/commits`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      message: `chore(tokens): sync Subliminal tokens from Figma [${new Date().toISOString()}]`,
      tree: newTreeSha,
      parents: [headSha],
    }),
  });
  if (!newCommitRes.ok) throw await failure(newCommitRes, 'Failed to create the commit');
  const newCommitSha: string = (await newCommitRes.json()).sha;

  const updateRes = await fetch(`${base}/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: 'PATCH',
    headers: h,
    body: JSON.stringify({ sha: newCommitSha }),
  });
  if (!updateRes.ok) throw await failure(updateRes, 'Failed to update the branch');
  return true;
}

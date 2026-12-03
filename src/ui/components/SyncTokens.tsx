import React, { useEffect, useMemo, useState } from 'react';
import { GitHubConfig, SubliminalTokenExport } from '../../types';
import { Button, CollectionList, ExternalLink, Scroll } from './ui';
import { ExportProblems } from './ExportProblems';
import { DOCS_URL } from '../config';
import { fetchRemoteCounts, syncToGitHub } from '../lib/github';
import { collectionRows } from '../lib/tokenFiles';

interface Props {
  config: GitHubConfig;
  tokens: SubliminalTokenExport | null;
  loading: boolean;
  /** Settings → "Subliminal Design System (Github)" is switched off. */
  syncEnabled: boolean;
}

export function SyncTokens({ config, tokens, loading, syncEnabled }: Props) {
  const [remote, setRemote] = useState<Record<string, number | null> | null>(null);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'syncing' | 'done' | 'unchanged' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [refresh, setRefresh] = useState(0);

  // Compare against the repo whenever the extracted tokens change, and again after a sync.
  useEffect(() => {
    if (!tokens) return;
    let cancelled = false;
    setRemote(null);
    setCompareError(null);
    fetchRemoteCounts(config, tokens)
      .then((counts) => !cancelled && setRemote(counts))
      .catch((err) => !cancelled && setCompareError(err instanceof Error ? err.message : 'Could not compare with the repository.'));
    return () => {
      cancelled = true;
    };
    // `config` is deliberately not a dependency: editing a field on another screen remounts this one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokens, refresh]);

  const rows = useMemo(() => {
    if (!tokens) return [];
    return collectionRows(tokens).map((row) => ({
      ...row,
      delta: remote ? row.count - (remote[row.name] ?? 0) : undefined,
    }));
  }, [tokens, remote]);

  const handleSync = async () => {
    if (!tokens) return;
    setStatus('syncing');
    try {
      const changed = await syncToGitHub(config, tokens);
      setStatus(changed ? 'done' : 'unchanged');
      setMessage(
        changed
          ? `Synced to ${config.owner}/${config.repo} on “${config.branch}”.`
          : `${config.owner}/${config.repo} already matches your Figma variables.`,
      );
      setRefresh((n) => n + 1);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Sync failed.');
    }
  };

  const busy = loading || status === 'syncing';

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Sync tokens</h1>
        <p>
          Tokens are compared to the last sync with your connected Github. Syncing aligns both your
          repo and Figma variables.
        </p>
        {DOCS_URL && <ExternalLink href={DOCS_URL}>Learn more</ExternalLink>}
      </header>

      <Scroll>
        {!tokens ? (
          <p className="hint">Reading your Figma variables…</p>
        ) : (
          <>
            <ExportProblems problems={tokens.meta.problems} />
            {compareError && (
              <div className="banner banner-error" role="alert">
                {compareError}
              </div>
            )}
            {status === 'done' && <div className="banner banner-success">{message}</div>}
            {status === 'unchanged' && <div className="banner banner-success">{message}</div>}
            {status === 'error' && (
              <div className="banner banner-error" role="alert">
                {message}
              </div>
            )}
            <CollectionList rows={rows} />
          </>
        )}
      </Scroll>

      <div className="screen-actions">
        {!syncEnabled && <p className="hint">Github sync is turned off in Settings.</p>}
        <Button block disabled={!tokens || busy || !syncEnabled} onClick={handleSync}>
          {status === 'syncing' ? 'Syncing…' : 'Sync changes'}
        </Button>
      </div>
    </div>
  );
}

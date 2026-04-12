import React, { useState } from 'react';
import { GitHubConfig, ScanResult } from '../../types';
import {
  FileStatus,
  loadConfig,
  saveConfig,
  validateConfig,
  pushToGitHub,
} from '../lib/github';
import { buildEffectStylesJSON } from '../lib/effects';

interface Props {
  result: ScanResult | null;
  scanning: boolean;
  onScan: () => void;
}

type ViewState = 'form' | 'ready' | 'pushing' | 'success' | 'error';

const DEFAULT_CONFIG: GitHubConfig = {
  pat: '',
  owner: '',
  repo: '',
  branch: 'main',
  basePath: 'src/tokens/relay',
};

function buildConfig(saved: Partial<GitHubConfig>): GitHubConfig {
  return { ...DEFAULT_CONFIG, ...saved };
}

function isComplete(c: GitHubConfig): boolean {
  return !!(c.pat && c.owner && c.repo && c.branch);
}

export function GitHubExport({ result, scanning, onScan }: Props) {
  const [config, setConfig] = useState<GitHubConfig>(() => buildConfig(loadConfig()));
  const [showPat, setShowPat] = useState(false);
  const [viewState, setViewState] = useState<ViewState>(() =>
    isComplete(buildConfig(loadConfig())) ? 'ready' : 'form'
  );
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [validationOk, setValidationOk] = useState(false);
  const [fileStatuses, setFileStatuses] = useState<FileStatus[]>([]);
  const [commitUrl, setCommitUrl] = useState<string | null>(null);
  const [pushError, setPushError] = useState<string | null>(null);

  const handleFieldChange = (field: keyof GitHubConfig, value: string) => {
    setValidationOk(false);
    setValidationError(null);
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleValidate = async () => {
    setValidating(true);
    setValidationError(null);
    setValidationOk(false);
    const err = await validateConfig(config);
    setValidating(false);
    if (err) {
      setValidationError(err);
    } else {
      setValidationOk(true);
    }
  };

  const handleSaveConfig = () => {
    saveConfig(config);
    setViewState('ready');
  };

  const handleEditConfig = () => {
    setViewState('form');
    setValidationOk(false);
    setValidationError(null);
  };

  const handlePush = async () => {
    if (!result || result.collections.length === 0) return;
    setViewState('pushing');
    setPushError(null);
    setCommitUrl(null);

    const files = result.collections.map(col => ({
      fileName: col.fileName,
      content: JSON.stringify(col.tokens, null, 2),
    }));

    if (result.effectStyles) {
      files.push({
        fileName: result.effectStyles.fileName,
        content: buildEffectStylesJSON(result.effectStyles),
      });
    }

    const pushResult = await pushToGitHub(config, files, statuses => {
      setFileStatuses([...statuses]);
    });

    if (pushResult.success) {
      setCommitUrl(pushResult.commitUrl ?? null);
      setViewState('success');
    } else {
      setPushError(pushResult.error ?? 'Push failed.');
      setViewState('error');
    }
  };

  const handleRetry = () => {
    setViewState('ready');
    setFileStatuses([]);
    setPushError(null);
  };

  // ── Config form ─────────────────────────────────────────────────────────────
  if (viewState === 'form') {
    return (
      <div className="panel">
        <p className="panel-description">
          Push token files directly to your GitHub repo. Requires a Personal
          Access Token with the <strong>repo</strong> scope.
        </p>

        <div className="gh-form">
          <label className="gh-label">
            Personal Access Token
            <div className="gh-pat-row">
              <input
                className="gh-input"
                type={showPat ? 'text' : 'password'}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                value={config.pat}
                onChange={e => handleFieldChange('pat', e.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
              <button
                className="gh-pat-toggle"
                type="button"
                onClick={() => setShowPat(p => !p)}
                title={showPat ? 'Hide token' : 'Show token'}
              >
                {showPat ? '●' : '○'}
              </button>
            </div>
          </label>

          <div className="gh-row">
            <label className="gh-label gh-label--half">
              Owner
              <input
                className="gh-input"
                type="text"
                placeholder="acme-org"
                value={config.owner}
                onChange={e => handleFieldChange('owner', e.target.value)}
                spellCheck={false}
              />
            </label>
            <label className="gh-label gh-label--half">
              Repository
              <input
                className="gh-input"
                type="text"
                placeholder="design-system"
                value={config.repo}
                onChange={e => handleFieldChange('repo', e.target.value)}
                spellCheck={false}
              />
            </label>
          </div>

          <div className="gh-row">
            <label className="gh-label gh-label--half">
              Branch
              <input
                className="gh-input"
                type="text"
                placeholder="main"
                value={config.branch}
                onChange={e => handleFieldChange('branch', e.target.value)}
                spellCheck={false}
              />
            </label>
            <label className="gh-label gh-label--half">
              Base path
              <input
                className="gh-input"
                type="text"
                placeholder="src/tokens/relay"
                value={config.basePath}
                onChange={e => handleFieldChange('basePath', e.target.value)}
                spellCheck={false}
              />
            </label>
          </div>

          {validationError && (
            <div className="error-banner">{validationError}</div>
          )}
          {validationOk && (
            <div className="success-banner">Connection verified.</div>
          )}
        </div>

        <div className="action-row">
          <button
            className="btn primary"
            onClick={handleSaveConfig}
            disabled={!isComplete(config)}
          >
            Save & Continue
          </button>
          <button
            className="btn ghost"
            onClick={handleValidate}
            disabled={!isComplete(config) || validating}
          >
            {validating ? 'Testing…' : 'Test Connection'}
          </button>
        </div>
      </div>
    );
  }

  // ── Success ─────────────────────────────────────────────────────────────────
  if (viewState === 'success') {
    return (
      <div className="panel">
        <div className="success-banner">
          {fileStatuses.length} file{fileStatuses.length !== 1 ? 's' : ''} pushed
          to <strong>{config.owner}/{config.repo}</strong>.{' '}
          {commitUrl && (
            <a
              className="gh-commit-link"
              href={commitUrl}
              target="_blank"
              rel="noreferrer"
            >
              View commit →
            </a>
          )}
        </div>

        <ul className="collection-checklist">
          {fileStatuses.map(f => (
            <li key={f.fileName} className="collection-item found">
              <span className="dot found" />
              <span className="collection-file">{f.fileName}</span>
            </li>
          ))}
        </ul>

        <div className="action-row">
          <button className="btn ghost" onClick={handleEditConfig}>
            Edit config
          </button>
          <button className="btn ghost" onClick={onScan} disabled={scanning}>
            {scanning ? 'Scanning…' : 'Re-scan'}
          </button>
        </div>
      </div>
    );
  }

  // ── Pushing / error ─────────────────────────────────────────────────────────
  if (viewState === 'pushing' || viewState === 'error') {
    return (
      <div className="panel">
        <p className="panel-description">
          Pushing to <strong>{config.owner}/{config.repo}</strong>{' '}
          on branch <strong>{config.branch}</strong>…
        </p>

        <ul className="collection-checklist">
          {fileStatuses.map(f => (
            <li key={f.fileName} className="collection-item found">
              <span className={`dot ${f.state === 'done' ? 'found' : f.state === 'error' ? 'missing' : 'idle'}`} />
              <span className="collection-file">{f.fileName}</span>
              <span className="collection-count gh-file-state">
                {f.state === 'pushing' && <span className="gh-spinner" />}
                {f.state === 'done' && 'done'}
                {f.state === 'error' && 'error'}
                {f.state === 'pending' && 'pending'}
              </span>
            </li>
          ))}
        </ul>

        {viewState === 'error' && pushError && (
          <div className="error-banner">{pushError}</div>
        )}

        {viewState === 'error' && (
          <div className="action-row">
            <button className="btn primary" onClick={handleRetry}>Retry</button>
            <button className="btn ghost" onClick={handleEditConfig}>Edit config</button>
          </div>
        )}
      </div>
    );
  }

  // ── Ready ───────────────────────────────────────────────────────────────────
  const foundNames = result ? new Set(result.collections.map(c => c.collectionName)) : new Set();
  const totalFiles = (result?.collections.length ?? 0) + (result?.effectStyles ? 1 : 0);

  return (
    <div className="panel">
      <div className="gh-config-summary">
        <span className="gh-config-pill">{config.owner}/{config.repo}</span>
        <span className="gh-config-pill">{config.branch}</span>
        {config.basePath && (
          <span className="gh-config-pill gh-config-pill--path">{config.basePath}</span>
        )}
        <button className="gh-edit-link" onClick={handleEditConfig}>Edit</button>
      </div>

      {!result ? (
        <>
          <p className="panel-description">
            Scan your Figma file first, then push all token files to GitHub in
            one commit.
          </p>
          <div className="action-row">
            <button className="btn primary" onClick={onScan} disabled={scanning}>
              {scanning ? 'Scanning…' : 'Scan Collections'}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="panel-description">
            Scanned <strong>{result.figmaFileName}</strong> — found{' '}
            <strong>{foundNames.size}</strong> of 6 collections
            {result.effectStyles && <>, <strong>{result.effectStyles.styleCount}</strong> effect styles</>}
            {totalFiles > foundNames.size && <> ({totalFiles} files)</>}.
          </p>

          <ul className="collection-checklist">
            {result.collections.map(f => (
              <li key={f.fileName} className="collection-item found">
                <span className="dot found" />
                <span className="collection-name">{f.collectionName}</span>
                <span className="collection-file">{f.fileName}</span>
                <span className="collection-count">{f.tokenCount} tokens</span>
              </li>
            ))}
            {result.missing.map(name => (
              <li key={name} className="collection-item missing">
                <span className="dot missing" />
                <span className="collection-name">{name}</span>
                <span className="collection-missing-label">not found</span>
              </li>
            ))}

            {result.effectStyles ? (
              <li className="collection-item found">
                <span className="dot found" />
                <span className="collection-name">Effect Styles</span>
                <span className="collection-file">{result.effectStyles.fileName}</span>
                <span className="collection-count">{result.effectStyles.styleCount} styles</span>
              </li>
            ) : (
              <li className="collection-item missing">
                <span className="dot missing" />
                <span className="collection-name">Effect Styles</span>
                <span className="collection-missing-label">none found</span>
              </li>
            )}
          </ul>

          {result.missing.length > 0 && (
            <div className="warning-banner">
              {result.missing.length} collection{result.missing.length > 1 ? 's' : ''} missing — will be skipped.
            </div>
          )}

          <div className="action-row">
            <button
              className="btn primary"
              onClick={handlePush}
              disabled={result.collections.length === 0}
            >
              Push to GitHub
            </button>
            <button className="btn ghost" onClick={onScan} disabled={scanning}>
              {scanning ? 'Scanning…' : 'Re-scan'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

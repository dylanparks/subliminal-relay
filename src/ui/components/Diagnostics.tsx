import React, { useState } from 'react';
import { DiagnosticReport } from '../../types';
import { copyToClipboard } from '../lib/clipboard';
import { Button, IconArrowLeft, Scroll } from './ui';

interface Props {
  report: DiagnosticReport | null;
  loading: boolean;
  onRun: () => void;
  onBack: () => void;
}

/**
 * Reports what `valuesByMode` actually returns, shape by shape. It was written to settle whether
 * the Plugin API exposes "alias + opacity" at all — it does, as VARIABLE_EXPRESSION /
 * COMPOSE_COLOR — and it stays useful as a way to spot a value shape Relay doesn't yet handle
 * after Figma ships something new or the file gets restructured.
 */
export function Diagnostics({ report, loading, onRun, onBack }: Props) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const handleCopy = async () => {
    if (!report) return;
    const succeeded = await copyToClipboard(JSON.stringify(report, null, 2));
    setCopyState(succeeded ? 'copied' : 'failed');
    setTimeout(() => setCopyState('idle'), 2000);
  };

  return (
    <div className="screen">
      <header className="screen-head screen-head-tight">
        <Button variant="text" size="xsmall" className="back" onClick={onBack}>
          <IconArrowLeft size={16} />
          Back
        </Button>
        <h1>Diagnostics</h1>
        <p>
          Inspects the raw value shapes the Plugin API returns for this file’s variables — including
          alias-plus-opacity colours, and any collection that is subscribed from another library
          rather than owned here. Run it whenever an export looks incomplete.
        </p>
      </header>

      <Scroll>
      {!report ? (
        <p className="hint">No diagnostic run yet.</p>
      ) : (
        <>
          <div className="diagnostic-verdict">
            <strong>Verdict</strong>
            <p>{report.pluginApiVerdict}</p>
          </div>

          <div className="diagnostic-section">
            <strong>Collections</strong>
            <ul>
              {report.collections.map((c) => (
                <li key={c.id}>
                  {c.name} — {c.variableCount} variables, modes:{' '}
                  {c.modes.map((m) => m.name).join(', ')}
                  {c.isRemote ? ' (remote/library)' : ''}
                </li>
              ))}
            </ul>
          </div>

          <div className="diagnostic-section">
            <strong>Library collections (published from other files)</strong>
            {report.libraryLookupError ? (
              <p className="hint">Lookup failed: {report.libraryLookupError}</p>
            ) : report.libraryCollections.length === 0 ? (
              <p className="hint">
                None — every collection is local, so nothing is being missed this way.
              </p>
            ) : (
              <ul>
                {report.libraryCollections.map((c) => (
                  <li key={c.key}>
                    {c.name} — from “{c.libraryName}”
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="diagnostic-section">
            <strong>Raw value shapes across all colour variables</strong>
            <ul>
              {Object.keys(report.valueShapeCounts).map((shape) => (
                <li key={shape}>
                  {shape}: {report.valueShapeCounts[shape]}
                </li>
              ))}
            </ul>
          </div>

          <div className="diagnostic-section">
            <strong>Probes (a sample of each value shape, dumped raw)</strong>
            <div className="token-preview">
              <pre>{JSON.stringify(report.probes, null, 2)}</pre>
            </div>
          </div>

        </>
      )}
      </Scroll>

      <div className="screen-actions">
        <Button block onClick={onRun} disabled={loading}>
          {loading ? 'Inspecting…' : report ? 'Re-run diagnostic' : 'Run diagnostic'}
        </Button>
        {report && (
          <Button variant="text" size="xsmall" onClick={handleCopy}>
            {copyState === 'copied' ? 'Copied!' : copyState === 'failed' ? 'Copy failed' : 'Copy report'}
          </Button>
        )}
      </div>
    </div>
  );
}

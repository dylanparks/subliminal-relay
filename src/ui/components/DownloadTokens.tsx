import React from 'react';
import { SubliminalTokenExport } from '../../types';
import { Button, CollectionList, Scroll } from './ui';
import { ExportProblems } from './ExportProblems';
import { buildZip, collectionRows, download, ZIP_NAME } from '../lib/tokenFiles';

interface Props {
  tokens: SubliminalTokenExport | null;
  /** Settings → "Local storage" is switched off. */
  enabled: boolean;
  onImport: () => void;
}

export function DownloadTokens({ tokens, enabled, onImport }: Props) {
  // One archive, one save dialog. Downloading each file separately opened a dialog per file in
  // Figma desktop — eight of them for a full export of the current file. The .zip also holds
  // effect-styles.json and text-styles.json.
  const downloadAll = () => {
    if (tokens) download(ZIP_NAME, buildZip(tokens));
  };

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Download tokens</h1>
        <p>
          Manually make updates to your tokens by downloading locally and saving it on your local
          Subliminal developer environment.
        </p>
      </header>

      <Scroll>
        {!tokens ? (
          <p className="hint">Reading your Figma variables…</p>
        ) : (
          <>
            <ExportProblems problems={tokens.meta.problems} />
            <CollectionList rows={collectionRows(tokens)} />
          </>
        )}
      </Scroll>

      <div className="screen-actions">
        {!enabled && <p className="hint">Local storage is turned off in Settings.</p>}
        <Button block disabled={!tokens || !enabled} onClick={downloadAll}>
          Download Tokens
        </Button>
        <Button variant="text" size="xsmall" disabled={!enabled} onClick={onImport}>
          Import new tokens
        </Button>
      </div>
    </div>
  );
}

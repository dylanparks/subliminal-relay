import React from 'react';
import { SubliminalTokenExport } from '../../types';
import { BackButton, Button, CollectionList, Scroll } from './ui';
import { ExportProblems } from './ExportProblems';
import { buildZip, collectionRows, download, ZIP_NAME } from '../lib/tokenFiles';

interface Props {
  tokens: SubliminalTokenExport | null;
  onImport: () => void;
  onBack: () => void;
}

export function DownloadTokens({ tokens, onImport, onBack }: Props) {
  // One archive, one save dialog. Downloading each file separately opened a dialog per file in
  // Figma desktop — eight of them for a full export of the current file. The .zip also holds
  // effect-styles.json and text-styles.json.
  const downloadAll = () => {
    if (tokens) download(ZIP_NAME, buildZip(tokens));
  };

  return (
    <div className="screen">
      <header className="screen-head screen-head-tight">
        <BackButton onClick={onBack} />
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
        <Button block disabled={!tokens} onClick={downloadAll}>
          Download Tokens
        </Button>
        <Button variant="text" size="xsmall" onClick={onImport}>
          Import new tokens
        </Button>
      </div>
    </div>
  );
}

import React, { useRef, useState } from 'react';
import { ImportFile, ImportReport } from '../../types';
import { BackButton, Button, ExternalLink, IconUpload } from './ui';
import { DOCS_URL } from '../config';
import { copyToClipboard } from '../lib/clipboard';
import { json, readZip } from '../lib/tokenFiles';

interface Props {
  loading: boolean;
  report: ImportReport | null;
  onImport: (files: ImportFile[]) => void;
  /** Called when the user picks a new archive, so a previous report doesn't linger. */
  onReset: () => void;
  onBack: () => void;
}

const SHOWN = 6;

export function ImportTokens({ loading, report, onImport, onReset, onBack }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [picked, setPicked] = useState<{ name: string; files: ImportFile[]; ignored: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    onReset();
    setPicked(null);
    setError(null);

    if (!file.name.toLowerCase().endsWith('.zip')) {
      setError('That isn’t a .zip file. Choose the zip you downloaded from Relay or SDS.');
      return;
    }
    try {
      const { files, ignored } = readZip(await file.arrayBuffer());
      if (files.length === 0) {
        setError('No *.tokens.json files were found in that zip.');
        return;
      }
      setPicked({ name: file.name, files, ignored });
    } catch (err) {
      setError(`Couldn’t read that zip: ${err instanceof Error ? err.message : 'unknown error'}`);
    }
  };

  const collections = picked ? new Set(picked.files.map((f) => f.fileName.replace(/\.[^.]+\.tokens\.json$/, ''))).size : 0;

  const copySkips = async () => {
    if (report && (await copyToClipboard(json(report.skipped)))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="screen">
      <header className="screen-head screen-head-tight">
        <BackButton onClick={onBack} />
        <h1>Import tokens</h1>
        <p>Add your own zip packaged SDS tokens to automatically be synced as SDS Figma variables.</p>
        {DOCS_URL && <ExternalLink href={DOCS_URL}>How it works</ExternalLink>}
      </header>

      <div
        className={`dropzone${dragging ? ' is-dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          readFile(e.dataTransfer.files[0]);
        }}
      >
        <input
          ref={input}
          type="file"
          accept=".zip,application/zip"
          hidden
          onChange={(e) => {
            readFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {report ? (
          <div className="import-result">
            <strong>Imported into Figma</strong>
            <p>
              {report.collectionsCreated.length > 0 &&
                `${report.collectionsCreated.length} collection${report.collectionsCreated.length === 1 ? '' : 's'} created, `}
              {report.variablesCreated} variables created, {report.variablesUpdated} updated,{' '}
              {report.valuesSet} values written.
            </p>
            {report.skipped.length > 0 && (
              <>
                <p className="import-skipped">
                  {report.skipped.length} token{report.skipped.length === 1 ? '' : 's'} skipped:
                </p>
                <ul>
                  {report.skipped.slice(0, SHOWN).map((s) => (
                    <li key={`${s.fileName}:${s.tokenPath}`}>
                      <code>{s.tokenPath}</code> — {s.reason}
                    </li>
                  ))}
                </ul>
                {report.skipped.length > SHOWN && <p>…and {report.skipped.length - SHOWN} more.</p>}
                <button type="button" className="link-btn" onClick={copySkips}>
                  {copied ? 'Copied' : 'Copy skipped list'}
                </button>
              </>
            )}
            <Button size="xsmall" variant="primary" onClick={() => input.current?.click()}>
              Upload another .zip
            </Button>
          </div>
        ) : picked ? (
          <div className="import-result">
            <strong>{picked.name}</strong>
            <p>
              {picked.files.length} token file{picked.files.length === 1 ? '' : 's'} across {collections}{' '}
              collection{collections === 1 ? '' : 's'}. Existing variables with the same names will be
              overwritten.
            </p>
            {picked.ignored.length > 0 && (
              <p className="import-skipped">Ignored: {picked.ignored.slice(0, 3).join(', ')}{picked.ignored.length > 3 ? '…' : ''}</p>
            )}
            <div className="import-buttons">
              <Button size="xsmall" variant="primary" disabled={loading} onClick={() => onImport(picked.files)}>
                {loading ? 'Importing…' : 'Import into Figma'}
              </Button>
              <Button size="xsmall" variant="text" disabled={loading} onClick={() => input.current?.click()}>
                Choose another
              </Button>
            </div>
          </div>
        ) : (
          <>
            <IconUpload size={24} />
            <p className="dropzone-title">Drag &amp; drop your SDS .zip folder</p>
            {error && <p className="dropzone-error">{error}</p>}
            <Button size="xsmall" variant="primary" onClick={() => input.current?.click()}>
              Upload .zip
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

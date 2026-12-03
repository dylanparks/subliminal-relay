import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate';
import { DesignToken, ImportFile, SubliminalTokenExport, TokenCollection } from '../../types';
import { CollectionRow } from '../components/ui';

/**
 * The name SDS's `sds-build-tokens` CLI looks for when run without `--input`, so a download can
 * be dropped into a project as-is.
 */
export const ZIP_NAME = 'subliminal-tokens.zip';

const EXTRA_FILES = ['effect-styles.json', 'text-styles.json'] as const;

export const json = (value: unknown) => JSON.stringify(value, null, 2);

/** A leaf token has a `$value`; groups (and the root `$extensions`) don't. */
function isToken(node: unknown): node is DesignToken {
  return !!node && typeof node === 'object' && '$value' in (node as object);
}

export function countTokens(group: TokenCollection): number {
  let count = 0;
  for (const [key, child] of Object.entries(group)) {
    if (key.startsWith('$')) continue;
    count += isToken(child) ? 1 : countTokens(child as TokenCollection);
  }
  return count;
}

/** Everything a sync or download writes, by repo-relative file name. */
export function exportFiles(tokens: SubliminalTokenExport): Record<string, string> {
  const files: Record<string, string> = {};
  for (const file of tokens.files) files[file.fileName] = json(file.tokens);
  files['effect-styles.json'] = json(tokens.effectStyles);
  files['text-styles.json'] = json(tokens.textStyles);
  return files;
}

/**
 * One row per collection, in file order. Modes share a variable count, so the count is the first
 * mode's — which is also what the sync diff compares.
 */
export function collectionRows(tokens: SubliminalTokenExport): CollectionRow[] {
  const rows = new Map<string, CollectionRow>();
  for (const file of tokens.files) {
    const row = rows.get(file.collectionName);
    if (row) {
      row.fileNames.push(file.fileName);
    } else {
      rows.set(file.collectionName, {
        name: file.collectionName,
        fileNames: [file.fileName],
        count: countTokens(file.tokens),
      });
    }
  }
  return [...rows.values()];
}

export function download(fileName: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/** Every file at the archive root — the same layout as a hand-made ZIP. */
export function buildZip(tokens: SubliminalTokenExport): Blob {
  const entries: Record<string, Uint8Array> = {};
  for (const [name, content] of Object.entries(exportFiles(tokens))) entries[name] = strToU8(content);

  const zip = zipSync(entries, { level: 6 });
  // Copy into a plain ArrayBuffer: TS's DOM typings reject a Uint8Array that might be backed by
  // a SharedArrayBuffer as a BlobPart.
  return new Blob([zip.slice().buffer as ArrayBuffer], { type: 'application/zip' });
}

/**
 * Reads the `*.tokens.json` files out of a zip. Anything else in the archive (the styles files,
 * stray folders, OS metadata) is ignored and named in `ignored`, so the user can see what wasn't
 * used.
 */
export function readZip(buffer: ArrayBuffer): { files: ImportFile[]; ignored: string[] } {
  const entries = unzipSync(new Uint8Array(buffer));
  const files: ImportFile[] = [];
  const ignored: string[] = [];

  for (const [path, data] of Object.entries(entries)) {
    if (path.endsWith('/')) continue; // directory entry
    const fileName = path.split('/').pop() as string;
    if (fileName.endsWith('.tokens.json') && !path.includes('__MACOSX')) {
      files.push({ fileName, tokens: JSON.parse(strFromU8(data)) as TokenCollection });
    } else if (!(EXTRA_FILES as readonly string[]).includes(fileName)) {
      ignored.push(path);
    }
  }
  return { files, ignored };
}

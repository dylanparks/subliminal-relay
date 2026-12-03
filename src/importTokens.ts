/**
 * importTokens.ts — Subliminal Relay
 *
 * The reverse of extraction: writes `*.tokens.json` files (Relay's own export, or a native Figma
 * "Export variables" download — the shapes are the same) into this file's variables.
 *
 * Runs in the plugin sandbox. It is written against the Plugin API's documented surface only, and
 * has not been exercised in Figma — see CLAUDE.md. Anything it can't write faithfully is skipped
 * and listed in the report rather than approximated.
 */

import {
  AliasData,
  ColorValue,
  DesignToken,
  ImportFile,
  ImportReport,
  TokenCollection,
} from './types';

/** `Colour mode` / `Colormode` / `color-mode` all name the same collection. */
const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

const TYPE_BY_TOKEN: Record<string, VariableResolvedDataType> = {
  color: 'COLOR',
  number: 'FLOAT',
  string: 'STRING',
  boolean: 'BOOLEAN',
};

/** Inverse of `NATIVE_SCOPE_NAMES` in code.ts. */
const API_SCOPE_NAMES: Record<string, string> = { STROKE: 'STROKE_COLOR' };

interface FlatToken {
  name: string; // Figma variable name, slash-separated
  token: DesignToken;
}

function isToken(node: unknown): node is DesignToken {
  return !!node && typeof node === 'object' && '$value' in (node as object);
}

function flatten(group: TokenCollection, prefix: string[] = [], out: FlatToken[] = []): FlatToken[] {
  for (const [key, child] of Object.entries(group)) {
    if (key.startsWith('$')) continue;
    if (isToken(child)) out.push({ name: [...prefix, key].join('/'), token: child });
    else flatten(child as TokenCollection, [...prefix, key], out);
  }
  return out;
}

interface ParsedFile {
  file: ImportFile;
  collectionName: string;
  modeName: string;
  tokens: FlatToken[];
}

/**
 * `<Collection>.<Mode>.tokens.json`. The root `$extensions['com.figma.modeName']` gives the mode
 * exactly; without it the mode is whatever follows the last dot in the stem.
 */
function parseFile(file: ImportFile): ParsedFile {
  const stem = file.fileName.replace(/\.tokens\.json$/, '');
  const declared = (file.tokens.$extensions as unknown as Record<string, unknown> | undefined)?.[
    'com.figma.modeName'
  ];

  let collectionName = stem;
  let modeName = typeof declared === 'string' ? declared : '';

  if (modeName && stem.endsWith(`.${modeName}`)) {
    collectionName = stem.slice(0, -(modeName.length + 1));
  } else {
    const dot = stem.lastIndexOf('.');
    if (dot > 0) {
      collectionName = stem.slice(0, dot);
      modeName = modeName || stem.slice(dot + 1);
    }
  }

  return { file, collectionName, modeName: modeName || 'Value', tokens: flatten(file.tokens) };
}

function toRgba(value: ColorValue): RGBA {
  const [r, g, b] = value.components;
  return { r, g, b, a: value.alpha };
}

function isColorValue(value: unknown): value is ColorValue {
  return (
    !!value &&
    typeof value === 'object' &&
    Array.isArray((value as ColorValue).components) &&
    (value as ColorValue).components.length === 3
  );
}

export async function importTokens(files: ImportFile[]): Promise<ImportReport> {
  const report: ImportReport = {
    collectionsCreated: [],
    collectionsUpdated: [],
    variablesCreated: 0,
    variablesUpdated: 0,
    valuesSet: 0,
    skipped: [],
  };
  const skip = (fileName: string, tokenPath: string, reason: string) =>
    report.skipped.push({ fileName, tokenPath, reason });

  const parsed = files.map(parseFile);
  if (parsed.length === 0) throw new Error('The zip contains no *.tokens.json files.');

  // ── Collections: reuse by normalised name, create the rest ────────────────
  const existing = await figma.variables.getLocalVariableCollectionsAsync();
  const byKey = new Map<string, VariableCollection>(existing.map((c) => [normalize(c.name), c]));
  const modeIds = new Map<ParsedFile, string>();
  const created = new Set<string>();

  for (const p of parsed) {
    const key = normalize(p.collectionName);
    let collection = byKey.get(key);

    if (!collection) {
      collection = figma.variables.createVariableCollection(p.collectionName);
      byKey.set(key, collection);
      report.collectionsCreated.push(p.collectionName);
      created.add(key);
      // A new collection starts with one unnamed mode; the first file claims it.
      collection.renameMode(collection.modes[0].modeId, p.modeName);
      modeIds.set(p, collection.modes[0].modeId);
      continue;
    }

    if (!created.has(key) && !report.collectionsUpdated.includes(collection.name)) {
      report.collectionsUpdated.push(collection.name);
    }

    let mode = collection.modes.find((m) => normalize(m.name) === normalize(p.modeName));
    if (!mode) {
      try {
        const modeId = collection.addMode(p.modeName);
        mode = { modeId, name: p.modeName };
      } catch (err) {
        // Free Figma plans cap modes per collection.
        const reason = err instanceof Error ? err.message : 'could not add mode';
        for (const t of p.tokens) skip(p.file.fileName, t.name, `mode "${p.modeName}" not created: ${reason}`);
        continue;
      }
    }
    modeIds.set(p, mode.modeId);
  }

  // ── Variables: make sure every named variable exists before any alias is written ───────────
  const variablesByCollection = new Map<string, Map<string, Variable>>();
  for (const collection of byKey.values()) {
    const map = new Map<string, Variable>();
    for (const id of collection.variableIds) {
      const variable = await figma.variables.getVariableByIdAsync(id);
      if (variable) map.set(variable.name, variable);
    }
    variablesByCollection.set(collection.id, map);
  }

  const counted = new Set<string>();
  for (const p of parsed) {
    const collection = byKey.get(normalize(p.collectionName))!;
    const vars = variablesByCollection.get(collection.id)!;

    for (const { name, token } of p.tokens) {
      const type = TYPE_BY_TOKEN[token.$type];
      if (!type) {
        skip(p.file.fileName, name, `unsupported $type "${token.$type}"`);
        continue;
      }

      let variable = vars.get(name);
      if (!variable) {
        variable = figma.variables.createVariable(name, collection, type);
        vars.set(name, variable);
        counted.add(variable.id);
        report.variablesCreated++;
      } else if (variable.resolvedType !== type) {
        skip(p.file.fileName, name, `existing variable is ${variable.resolvedType}, file says ${type}`);
        continue;
      } else if (!counted.has(variable.id)) {
        // Each existing variable counts once, however many modes' files mention it.
        counted.add(variable.id);
        report.variablesUpdated++;
      }

      const ext = token.$extensions;
      variable.description = token.$description || '';
      const scopes = ext?.['com.figma.scopes'];
      if (scopes) {
        try {
          variable.scopes = scopes.map((s) => API_SCOPE_NAMES[s] || s) as VariableScope[];
        } catch {
          skip(p.file.fileName, name, `scopes not applied: ${scopes.join(', ')}`);
        }
      }
    }
  }

  // ── Values ───────────────────────────────────────────────────────────────────
  const lookupRef = (collection: VariableCollection, ref: string): Variable | undefined => {
    for (const variable of variablesByCollection.get(collection.id)!.values()) {
      if (variable.name.split('/').join('.') === ref) return variable;
    }
    return undefined;
  };

  const lookupAlias = async (collection: VariableCollection, data: AliasData): Promise<Variable | undefined> => {
    const target = byKey.get(normalize(data.targetVariableSetName));
    const byName = target ? variablesByCollection.get(target.id)!.get(data.targetVariableName) : undefined;
    if (byName) return byName;
    // A library variable isn't in any local collection; its id may still resolve in this file.
    try {
      return (await figma.variables.getVariableByIdAsync(data.targetVariableId)) || undefined;
    } catch {
      return undefined;
    }
  };

  for (const p of parsed) {
    const modeId = modeIds.get(p);
    if (!modeId) continue;
    const collection = byKey.get(normalize(p.collectionName))!;
    const vars = variablesByCollection.get(collection.id)!;

    for (const { name, token } of p.tokens) {
      const variable = vars.get(name);
      if (!variable || variable.resolvedType !== TYPE_BY_TOKEN[token.$type]) continue; // reported above

      const ext = token.$extensions;
      const raw = token.$value;

      if (ext?.['com.figma.composedColor']) {
        // Alias + opacity has no documented write API; the read shape is undocumented too.
        skip(p.file.fileName, name, 'composed colour (alias + opacity) can’t be written yet');
        continue;
      }
      if (ext?.['com.subliminal.unreadableValue'] || ext?.['com.subliminal.unsupportedExpression'] || raw === '') {
        skip(p.file.fileName, name, 'file marks this value as unreadable');
        continue;
      }

      try {
        if (ext?.['com.figma.aliasData']) {
          const target = await lookupAlias(collection, ext['com.figma.aliasData']);
          if (!target) {
            skip(p.file.fileName, name, `alias target "${ext['com.figma.aliasData'].targetVariableName}" not found`);
            continue;
          }
          variable.setValueForMode(modeId, figma.variables.createVariableAlias(target));
        } else if (typeof raw === 'string' && /^\{.+\}$/.test(raw)) {
          const target = lookupRef(collection, raw.slice(1, -1));
          if (!target) {
            skip(p.file.fileName, name, `alias target ${raw} not found`);
            continue;
          }
          variable.setValueForMode(modeId, figma.variables.createVariableAlias(target));
        } else if (isColorValue(raw)) {
          variable.setValueForMode(modeId, toRgba(raw));
        } else if (typeof raw === 'object') {
          skip(p.file.fileName, name, 'unrecognised value shape');
          continue;
        } else {
          variable.setValueForMode(modeId, raw);
        }
        report.valuesSet++;
      } catch (err) {
        skip(p.file.fileName, name, err instanceof Error ? err.message : 'write failed');
      }
    }
  }

  return report;
}

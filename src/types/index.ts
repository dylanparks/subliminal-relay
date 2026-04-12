// ─── Effect Style Types ──────────────────────────────────────────────────────

export interface RawRGBA {
  r: number; g: number; b: number; a: number;
}

export interface RawVector {
  x: number; y: number;
}

export interface RawDropShadowEffect {
  type: 'DROP_SHADOW';
  color: RawRGBA;
  offset: RawVector;
  radius: number;
  spread: number;
  visible: boolean;
  blendMode: string;
}

export interface RawInnerShadowEffect {
  type: 'INNER_SHADOW';
  color: RawRGBA;
  offset: RawVector;
  radius: number;
  spread: number;
  visible: boolean;
  blendMode: string;
}

export interface RawBlurEffect {
  type: 'LAYER_BLUR' | 'BACKGROUND_BLUR';
  radius: number;
  visible: boolean;
}

export type RawEffect = RawDropShadowEffect | RawInnerShadowEffect | RawBlurEffect;

/**
 * Translated CSS/Emotion output for a single effect style.
 * Note: blend modes on effects cannot be expressed in CSS box-shadow and are
 * preserved only in $effects for downstream tooling.
 */
export interface EffectTokenValue {
  /** camelCase JS style object — usable directly as React inline styles or Emotion css() argument */
  css: Record<string, string>;
  /** Raw CSS declaration block, newline-separated, semicolon-terminated */
  cssRaw: string;
  /** Identical shape to css — named separately for Emotion consumer clarity */
  emotion: Record<string, string>;
}

export interface EffectStyleToken {
  $type: 'effect';
  $value: EffectTokenValue;
  /** Raw Figma effect data — retained for downstream programmatic use */
  $effects: RawEffect[];
}

export type EffectStyleTokenCollection = {
  [key: string]: EffectStyleToken | EffectStyleTokenCollection;
};

export interface EffectStyleFile {
  fileName: 'effect-styles.json';
  /** Number of named effect styles found (a style may contain multiple effect objects) */
  styleCount: number;
  tokens: EffectStyleTokenCollection;
}

// ─── Token Types ────────────────────────────────────────────────────────────

export type TokenValue = string | number | boolean;

export interface DesignToken {
  $value: TokenValue;
  $type: string;
  $description?: string;
}

export interface TokenCollection {
  [groupOrName: string]: DesignToken | TokenCollection;
}

// ─── Per-Collection Export ───────────────────────────────────────────────────

export interface CollectionFile {
  /** The exact Figma collection name (e.g. "Global Colors") */
  collectionName: string;
  /** The output filename in the ZIP (e.g. "global-colors.json", "intent-colors-dark.json") */
  fileName: string;
  /** Number of variables resolved from this collection mode */
  tokenCount: number;
  /** Nested token tree */
  tokens: TokenCollection;
  /**
   * The Figma mode name this file represents (e.g. "Lightmode", "Darkmode", "LG").
   * Omitted for single-mode collections.
   */
  modeName?: string;
}

export interface ScanResult {
  exportedAt: string;
  pluginVersion: string;
  figmaFileName: string;
  /** Collections that were found and scanned */
  collections: CollectionFile[];
  /** Target collection names not found in the file */
  missing: string[];
  /** Effect styles from "Static/" and "Interactive/" folders, if any were found */
  effectStyles?: EffectStyleFile;
}

// ─── GitHub Config ───────────────────────────────────────────────────────────

export interface GitHubConfig {
  /** Personal Access Token — stored in localStorage, only sent to api.github.com */
  pat: string;
  owner: string;
  repo: string;
  branch: string;
  /** Directory inside the repo where token files are written, e.g. "src/tokens/relay" */
  basePath: string;
}

// ─── Plugin Messages ─────────────────────────────────────────────────────────

export type PluginToUIMessage =
  | { type: 'SCAN_COMPLETE'; payload: ScanResult }
  | { type: 'EXPORT_ERROR'; message: string };

export type UIToPluginMessage =
  | { type: 'SCAN_COLLECTIONS' }
  | { type: 'CLOSE_PLUGIN' };

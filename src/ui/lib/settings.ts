import { GitHubConfig } from '../../types';

/** Everything except the token. See the note on `loadSavedConfig` in the old GitHubExport. */
export type SavedConfig = Omit<GitHubConfig, 'token'>;

export interface RelaySettings {
  language: 'en';
  /** Turns off transitions and animations. Starts from the OS "reduce motion" preference. */
  reducedMotion: boolean;
}

const CONFIG_KEY = 'subliminal-relay-gh-config';
const SETTINGS_KEY = 'subliminal-relay-settings';
/** Acceptance used to be a bare boolean here. It is now a versioned record in clientStorage. */
const LEGACY_TERMS_KEY = 'subliminal-relay-terms';

function osPrefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export const DEFAULT_SETTINGS: RelaySettings = { language: 'en', reducedMotion: false };

function read<T>(key: string): Partial<T> {
  try {
    return JSON.parse(localStorage.getItem(key) || '{}');
  } catch {
    return {};
  }
}

/**
 * Before profiles, the one repository was kept in this iframe's `localStorage`, and before 0.6.0 so
 * was its token. Returns that repository (never a token) once, and erases the old entry, so it can be
 * migrated into a profile.
 */
export function takeLegacyRepo(): SavedConfig | null {
  try {
    localStorage.removeItem(LEGACY_TERMS_KEY);
    const stored = read<GitHubConfig>(CONFIG_KEY);
    localStorage.removeItem(CONFIG_KEY);
    if (!stored.owner || !stored.repo) return null;
    return {
      owner: stored.owner,
      repo: stored.repo,
      branch: stored.branch || 'main',
      // Older versions pushed a single file at this path; it is now the folder the files go in.
      filePath: stored.filePath ? stored.filePath.replace(/\/?[^/]*\.json$/, '') : 'tokens',
    };
  } catch {
    return null;
  }
}

export function loadSettings(): RelaySettings {
  // Until the user chooses, follow the OS preference.
  return { ...DEFAULT_SETTINGS, reducedMotion: osPrefersReducedMotion(), ...read<RelaySettings>(SETTINGS_KEY) };
}

export function saveSettings(settings: RelaySettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable */
  }
}

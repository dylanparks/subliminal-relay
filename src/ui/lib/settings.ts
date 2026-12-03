import { GitHubConfig } from '../../types';

/** Everything except the token. See the note on `loadSavedConfig` in the old GitHubExport. */
export type SavedConfig = Omit<GitHubConfig, 'token'>;

export interface RelaySettings {
  /** Local download / import are available. */
  localStorage: boolean;
  /** "Sync changes" pushes to the connected repository. */
  githubSync: boolean;
  language: 'en';
}

const CONFIG_KEY = 'subliminal-relay-gh-config';
const SETTINGS_KEY = 'subliminal-relay-settings';
const TERMS_KEY = 'subliminal-relay-terms';

export const DEFAULT_SETTINGS: RelaySettings = { localStorage: true, githubSync: true, language: 'en' };

function read<T>(key: string): Partial<T> {
  try {
    return JSON.parse(localStorage.getItem(key) || '{}');
  } catch {
    return {};
  }
}

/**
 * A Personal Access Token is a credential: persisting it left it in plain text on disk, readable
 * by anything that can read the plugin's storage. It lives in memory for the session, and any
 * token an earlier version saved is erased on load.
 */
export function loadConfig(): SavedConfig {
  const stored = read<GitHubConfig>(CONFIG_KEY);
  if ('token' in stored) {
    delete stored.token;
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(stored));
    } catch {
      /* storage unavailable — nothing to erase either */
    }
  }
  return {
    owner: stored.owner || '',
    repo: stored.repo || '',
    branch: stored.branch || 'main',
    // Older versions pushed a single file at this path; it is now the folder the files go in.
    filePath: stored.filePath ? stored.filePath.replace(/\/?[^/]*\.json$/, '') : 'tokens',
  };
}

export function saveConfig(config: GitHubConfig): void {
  const { token: _token, ...persistable } = config;
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(persistable));
  } catch {
    /* storage unavailable */
  }
}

export function loadSettings(): RelaySettings {
  return { ...DEFAULT_SETTINGS, ...read<RelaySettings>(SETTINGS_KEY) };
}

export function saveSettings(settings: RelaySettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable */
  }
}

export const loadTermsAccepted = (): boolean => read<{ accepted: boolean }>(TERMS_KEY).accepted === true;

export function saveTermsAccepted(): void {
  try {
    localStorage.setItem(TERMS_KEY, JSON.stringify({ accepted: true }));
  } catch {
    /* storage unavailable */
  }
}

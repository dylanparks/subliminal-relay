/**
 * Pages the UI links out to. Left empty until the real pages exist — an empty value renders the
 * link as plain text (or hides the docs button) rather than pointing somewhere invented.
 */
export const DOCS_URL = '';
export const PRIVACY_URL = 'https://subliminaldesignsystem.com/privacy/';
export const TERMS_URL = 'https://subliminaldesignsystem.com/terms/';

/**
 * The version of each legal document the plugin was released against. Bump the matching value
 * whenever that document changes in a way users should re-accept; every user whose saved acceptance
 * doesn't match is shown the consent screen again, before anything else in the plugin runs.
 * Use the document's effective date, and keep it identical to the date shown on the website.
 */
export const LEGAL_VERSIONS = {
  terms: '2026-12-05',
  privacy: '2026-12-05',
} as const;

/** How long a remembered GitHub token is kept on this device before it is deleted. */
export const TOKEN_TTL_DAYS = 30;

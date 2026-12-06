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
 * The Terms and Privacy Policy are shared with the rest of Subliminal, so a page can change for
 * reasons that don't touch Relay (say, an analytics tool added to the website). Bump a value only
 * when a change affects Relay users: the Relay sections, or anything that changes what Relay
 * collects or what they agree to. Otherwise leave it, so people aren't asked to accept again for
 * nothing. The value is therefore the date Relay's part last changed, which can be earlier than the
 * date at the top of the page.
 */
export const LEGAL_VERSIONS = {
  terms: '2026-12-05',
  privacy: '2026-12-05',
} as const;

/** How long a remembered GitHub token is kept on this device before it is deleted. */
export const TOKEN_TTL_DAYS = 30;

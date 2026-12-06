import React, { useEffect, useState } from 'react';
import { ConsentOverlay } from './components/ConsentOverlay';
import { ConnectGitHub } from './components/ConnectGitHub';
import { Diagnostics } from './components/Diagnostics';
import { DownloadTokens } from './components/DownloadTokens';
import { GetStarted } from './components/GetStarted';
import { ImportTokens } from './components/ImportTokens';
import { Settings } from './components/Settings';
import { SyncTokens } from './components/SyncTokens';
import { Footer, FooterTarget } from './components/ui';
import { DOCS_URL, LEGAL_VERSIONS, TOKEN_TTL_DAYS } from './config';
import {
  ConsentRecord,
  DiagnosticReport,
  GitHubConfig,
  ImportFile,
  ImportReport,
  PluginToUIMessage,
  Profile,
  ProfilesState,
  StoredToken,
  SubliminalTokenExport,
  UIToPluginMessage,
} from '../types';
import { newProfileId, sameTarget } from './lib/profiles';
import { loadSettings, saveSettings, takeLegacyRepo } from './lib/settings';
import './styles/App.css';

type Screen = 'start' | 'connect' | 'sync' | 'download' | 'import' | 'settings' | 'diagnostics';

/** Which footer button each screen belongs to. */
const FOOTER_FOR: Record<Screen, FooterTarget | null> = {
  start: null,
  connect: null,
  sync: null,
  download: 'download',
  import: 'download',
  settings: 'settings',
  diagnostics: 'settings',
};

const BLANK_FORM: GitHubConfig = { token: '', owner: '', repo: '', branch: 'main', filePath: 'tokens' };

export default function App() {
  const [screen, setScreen] = useState<Screen>('start');
  // Screens the user came from, most recent last. Back pops it, so it always returns where they were.
  const [history, setHistory] = useState<Screen[]>([]);
  // Which way the last navigation went, so the incoming screen slides in from that side. 'none' on
  // load and for programmatic jumps (the boot straight to Sync), which shouldn't animate.
  const [direction, setDirection] = useState<'forward' | 'back' | 'none'>('none');
  const [settings, setSettings] = useState(loadSettings);
  const [tokens, setTokens] = useState<SubliminalTokenExport | null>(null);
  const [diagnostic, setDiagnostic] = useState<DiagnosticReport | null>(null);
  const [importReport, setImportReport] = useState<ImportReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // What the plugin has saved on this device (figma.clientStorage). Nothing renders until it has
  // loaded, because whether the consent screen is needed depends on it.
  const [storageReady, setStorageReady] = useState(false);
  const [consent, setConsent] = useState<ConsentRecord | null>(null);
  const [booted, setBooted] = useState(false);

  // Saved sync profiles hold no secret. Tokens are kept apart: `storedTokens` are the ones the user
  // chose to remember (on the device), `sessionTokens` are whatever was typed this session.
  const [profilesState, setProfilesState] = useState<ProfilesState>({ activeId: null, profiles: [] });
  const [storedTokens, setStoredTokens] = useState<Record<string, StoredToken>>({});
  const [sessionTokens, setSessionTokens] = useState<Record<string, string>>({});
  const [expiredIds, setExpiredIds] = useState<string[]>([]);

  // The Connect / Reconnect form. `formProfileId` is null while creating a new profile.
  const [form, setForm] = useState<GitHubConfig>(BLANK_FORM);
  const [formProfileId, setFormProfileId] = useState<string | null>(null);
  const [formRemember, setFormRemember] = useState(false);

  const consentCurrent =
    !!consent && consent.terms === LEGAL_VERSIONS.terms && consent.privacy === LEGAL_VERSIONS.privacy;

  const { profiles, activeId } = profilesState;
  const activeProfile = profiles.find((p) => p.id === activeId) ?? null;
  const tokenFor = (id: string) => sessionTokens[id] ?? storedTokens[id]?.token ?? '';
  const activeConfig: GitHubConfig | null = activeProfile
    ? {
        token: tokenFor(activeProfile.id),
        owner: activeProfile.owner,
        repo: activeProfile.repo,
        branch: activeProfile.branch,
        filePath: activeProfile.filePath,
      }
    : null;

  const post = (message: UIToPluginMessage) => parent.postMessage({ pluginMessage: message }, '*');

  const saveProfiles = (state: ProfilesState) => {
    setProfilesState(state);
    post({ type: 'STORAGE_SET_PROFILES', state });
  };

  useEffect(() => {
    post({ type: 'STORAGE_LOAD' });
  }, []);

  // Listen for messages from the Figma sandbox
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const msg = event.data.pluginMessage as PluginToUIMessage;
      if (!msg) return;

      switch (msg.type) {
        case 'TOKENS_EXTRACTED':
          setTokens(msg.payload);
          setLoading(false);
          break;
        case 'DIAGNOSTIC_COMPLETE':
          setDiagnostic(msg.payload);
          setLoading(false);
          break;
        case 'IMPORT_COMPLETE':
          setImportReport(msg.payload);
          setLoading(false);
          break;
        case 'STORAGE_LOADED': {
          let state: ProfilesState = msg.profiles ?? { activeId: null, profiles: [] };

          // First run with profiles: carry over the single repository older versions remembered.
          if (state.profiles.length === 0) {
            const legacy = takeLegacyRepo();
            if (legacy) {
              const profile: Profile = { id: newProfileId(), ...legacy, remember: false };
              state = { activeId: profile.id, profiles: [profile] };
              post({ type: 'STORAGE_SET_PROFILES', state });
            }
          }

          setProfilesState(state);
          setStoredTokens(msg.tokens);
          setExpiredIds(msg.expiredIds);
          setConsent(msg.consent);
          setStorageReady(true);
          break;
        }
        case 'EXPORT_ERROR':
          setError(msg.message);
          setLoading(false);
          break;
      }
    };

    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  const send = (message: UIToPluginMessage) => {
    setError(null);
    setLoading(true);
    post(message);
  };

  // With a remembered token for the active profile there is nothing to ask for, so open on Sync.
  // Held until the user has accepted the current terms: Sync talks to GitHub as soon as it mounts.
  useEffect(() => {
    if (!storageReady || !consentCurrent || booted) return;
    setBooted(true);
    if (activeProfile && storedTokens[activeProfile.id]) {
      setHistory(['start']);
      setScreen('sync');
      send({ type: 'EXTRACT_TOKENS' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageReady, consentCurrent, booted]);

  // The Reduced motion setting is read by the stylesheet, which switches animations off.
  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(settings.reducedMotion);
  }, [settings.reducedMotion]);

  const accept = () => {
    const record: ConsentRecord = {
      terms: LEGAL_VERSIONS.terms,
      privacy: LEGAL_VERSIONS.privacy,
      acceptedAt: new Date().toISOString(),
    };
    setConsent(record);
    post({ type: 'STORAGE_SET_CONSENT', record });
  };

  const go = (next: Screen) => {
    if (next === screen) return;
    setDirection('forward');
    setHistory((h) => [...h, screen]);
    setScreen(next);

    // The Sync and Download screens always work from a fresh read, so variables edited since the
    // last visit are never exported from a stale copy.
    if (next === 'sync' || next === 'download') {
      setTokens(null);
      send({ type: 'EXTRACT_TOKENS' });
    }
  };

  const back = () => {
    const target = history[history.length - 1] ?? 'start';
    setDirection('back');
    setHistory((h) => h.slice(0, -1));
    setScreen(target);
    // Coming back to a screen whose data was cleared by a visit elsewhere needs a fresh read.
    if ((target === 'sync' || target === 'download') && !tokens) {
      send({ type: 'EXTRACT_TOKENS' });
    }
  };

  const handleFooter = (target: FooterTarget) => {
    if (target === 'download') go('download');
    else if (target === 'settings') go('settings');
    else if (target === 'docs' && DOCS_URL) window.open(DOCS_URL, '_blank');
  };

  // ── Profiles ──────────────────────────────────────────────────────────────

  const startNewProfile = () => {
    setForm(BLANK_FORM);
    setFormProfileId(null);
    setFormRemember(false); // opt-in: never pre-ticked for a new profile
    go('connect');
  };

  const reconnect = (profile: Profile) => {
    setForm({ ...BLANK_FORM, owner: profile.owner, repo: profile.repo, branch: profile.branch, filePath: profile.filePath });
    setFormProfileId(profile.id);
    setFormRemember(profile.remember); // only ticked if the user opted in for this profile before
    go('connect');
  };

  const activate = (profile: Profile) => saveProfiles({ ...profilesState, activeId: profile.id });

  const syncProfile = (profile: Profile) => {
    saveProfiles({ ...profilesState, activeId: profile.id });
    go('sync');
  };

  const connect = () => {
    const target = { owner: form.owner.trim(), repo: form.repo.trim(), branch: form.branch.trim(), filePath: form.filePath.trim() };
    // Connecting to a repository that already has a profile updates it instead of duplicating it.
    const id = formProfileId ?? profiles.find((p) => sameTarget(p, target))?.id ?? newProfileId();
    const profile: Profile = { id, ...target, remember: formRemember };

    saveProfiles({
      activeId: id,
      profiles: profiles.some((p) => p.id === id) ? profiles.map((p) => (p.id === id ? profile : p)) : [...profiles, profile],
    });

    setSessionTokens((s) => ({ ...s, [id]: form.token }));
    if (formRemember) {
      const now = Date.now();
      const record: StoredToken = { token: form.token, savedAt: now, expiresAt: now + TOKEN_TTL_DAYS * 86_400_000 };
      post({ type: 'STORAGE_SET_TOKEN', profileId: id, record });
      setStoredTokens((t) => ({ ...t, [id]: record }));
    } else if (storedTokens[id]) {
      post({ type: 'STORAGE_CLEAR_TOKEN', profileId: id });
      setStoredTokens(({ [id]: _removed, ...rest }) => rest);
    }
    setExpiredIds((ids) => ids.filter((x) => x !== id));
    go('sync');
  };

  /** Deletes the profile and its saved token from this device. */
  const removeProfile = (id: string) => {
    post({ type: 'STORAGE_CLEAR_TOKEN', profileId: id });
    setStoredTokens(({ [id]: _removed, ...rest }) => rest);
    setSessionTokens(({ [id]: _removed, ...rest }) => rest);
    const remaining = profiles.filter((p) => p.id !== id);
    saveProfiles({ activeId: activeId === id ? remaining[0]?.id ?? null : activeId, profiles: remaining });
  };

  if (!storageReady) return <div className="app" />;

  if (!consentCurrent) {
    return (
      <div className="app">
        <ConsentOverlay previous={consent} onAccept={accept} onDecline={() => post({ type: 'CLOSE_PLUGIN' })} />
      </div>
    );
  }

  return (
    <div className="app">
      <main className="app-main">
        {error && (
          <div className="banner banner-error app-error" role="alert">
            {error}
          </div>
        )}

        <div key={screen} className={`screen-slot slide-${direction}`}>
        {screen === 'start' && (
          <GetStarted
            profiles={profiles}
            activeId={activeId}
            hasToken={(id) => !!tokenFor(id)}
            onConnect={startNewProfile}
            onLocal={() => go('download')}
            onSync={syncProfile}
            onReconnect={reconnect}
            onActivate={activate}
          />
        )}

        {screen === 'connect' && (
          <ConnectGitHub
            title={formProfileId ? 'Reconnect sync' : 'Connect to Github'}
            config={form}
            onChange={setForm}
            remember={formRemember}
            onRememberChange={setFormRemember}
            tokenExpired={!!formProfileId && expiredIds.includes(formProfileId)}
            onContinue={connect}
            onBack={back}
          />
        )}

        {screen === 'sync' && activeConfig && (
          <SyncTokens
            config={activeConfig}
            tokens={tokens}
            loading={loading}
            onBack={back}
          />
        )}

        {screen === 'download' && (
          <DownloadTokens tokens={tokens} onImport={() => go('import')} onBack={back} />
        )}

        {screen === 'import' && (
          <ImportTokens
            loading={loading}
            report={importReport}
            onReset={() => setImportReport(null)}
            onBack={back}
            onImport={(files: ImportFile[]) => send({ type: 'IMPORT_TOKENS', files })}
          />
        )}

        {screen === 'settings' && (
          <Settings
            settings={settings}
            profiles={profiles}
            activeId={activeId}
            onBack={back}
            onConfirm={(next, nextActiveId) => {
              setSettings(next);
              saveSettings(next);
              if (nextActiveId !== activeId) saveProfiles({ ...profilesState, activeId: nextActiveId });
              back();
            }}
            onAddSync={startNewProfile}
            onDiagnostics={() => go('diagnostics')}
            onRemoveProfile={removeProfile}
          />
        )}

        {screen === 'diagnostics' && (
          <Diagnostics
            report={diagnostic}
            loading={loading}
            onRun={() => send({ type: 'RUN_DIAGNOSTIC' })}
            onBack={back}
          />
        )}
        </div>
      </main>

      <Footer active={FOOTER_FOR[screen]} onNavigate={handleFooter} showDocs={!!DOCS_URL} />
    </div>
  );
}

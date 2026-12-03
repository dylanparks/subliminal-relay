import React, { useEffect, useState } from 'react';
import { ConnectGitHub } from './components/ConnectGitHub';
import { Diagnostics } from './components/Diagnostics';
import { DownloadTokens } from './components/DownloadTokens';
import { GetStarted } from './components/GetStarted';
import { ImportTokens } from './components/ImportTokens';
import { Settings } from './components/Settings';
import { SyncTokens } from './components/SyncTokens';
import { Footer, FooterTarget } from './components/ui';
import { DOCS_URL } from './config';
import {
  DiagnosticReport,
  GitHubConfig,
  ImportFile,
  ImportReport,
  PluginToUIMessage,
  SubliminalTokenExport,
  UIToPluginMessage,
} from '../types';
import { loadConfig, loadSettings, saveConfig, saveSettings } from './lib/settings';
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

export default function App() {
  const [screen, setScreen] = useState<Screen>('start');
  const [previous, setPrevious] = useState<Screen>('start');
  const [config, setConfig] = useState<GitHubConfig>(() => ({ token: '', ...loadConfig() }));
  const [settings, setSettings] = useState(loadSettings);
  const [tokens, setTokens] = useState<SubliminalTokenExport | null>(null);
  const [diagnostic, setDiagnostic] = useState<DiagnosticReport | null>(null);
  const [importReport, setImportReport] = useState<ImportReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    parent.postMessage({ pluginMessage: message }, '*');
  };

  const go = (next: Screen) => {
    setPrevious(screen);
    setScreen(next);

    // The Sync and Download screens always work from a fresh read, so variables edited since the
    // last visit are never exported from a stale copy.
    if (next === 'sync' || next === 'download') {
      setTokens(null);
      send({ type: 'EXTRACT_TOKENS' });
    }
  };

  const handleFooter = (target: FooterTarget) => {
    if (target === 'download') go('download');
    else if (target === 'settings') go('settings');
    else if (target === 'docs' && DOCS_URL) window.open(DOCS_URL, '_blank');
  };

  const connect = () => {
    saveConfig(config);
    go('sync');
  };

  return (
    <div className="app">
      <main className="app-main">
        {error && (
          <div className="banner banner-error app-error" role="alert">
            {error}
          </div>
        )}

        {screen === 'start' && <GetStarted onConnect={() => go('connect')} onLocal={() => go('download')} />}

        {screen === 'connect' && <ConnectGitHub config={config} onChange={setConfig} onContinue={connect} />}

        {screen === 'sync' && (
          <SyncTokens config={config} tokens={tokens} loading={loading} syncEnabled={settings.githubSync} />
        )}

        {screen === 'download' && (
          <DownloadTokens tokens={tokens} enabled={settings.localStorage} onImport={() => go('import')} />
        )}

        {screen === 'import' && (
          <ImportTokens
            loading={loading}
            report={importReport}
            onReset={() => setImportReport(null)}
            onImport={(files: ImportFile[]) => send({ type: 'IMPORT_TOKENS', files })}
          />
        )}

        {screen === 'settings' && (
          <Settings
            settings={settings}
            connection={config}
            onBack={() => setScreen(previous === 'settings' ? 'start' : previous)}
            onConfirm={(next) => {
              setSettings(next);
              saveSettings(next);
              setScreen(previous === 'settings' ? 'start' : previous);
            }}
            onAddSync={() => go('connect')}
            onDiagnostics={() => setScreen('diagnostics')}
          />
        )}

        {screen === 'diagnostics' && (
          <Diagnostics
            report={diagnostic}
            loading={loading}
            onRun={() => send({ type: 'RUN_DIAGNOSTIC' })}
            onBack={() => setScreen('settings')}
          />
        )}
      </main>

      <Footer active={FOOTER_FOR[screen]} onNavigate={handleFooter} showDocs={!!DOCS_URL} />
    </div>
  );
}

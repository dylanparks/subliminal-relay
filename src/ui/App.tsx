import React, { useEffect, useState } from 'react';
import { ZipExport } from './components/ZipExport';
import { GitHubExport } from './components/GitHubExport';
import { PluginToUIMessage, ScanResult } from '../types';
import './styles/global.css';
import './styles/App.css';

type Tab = 'github' | 'zip';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('github');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const msg = event.data.pluginMessage as PluginToUIMessage;
      if (!msg) return;

      switch (msg.type) {
        case 'SCAN_COMPLETE':
          setScanResult(msg.payload);
          setScanning(false);
          break;
        case 'EXPORT_ERROR':
          setError(msg.message);
          setScanning(false);
          break;
      }
    };

    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  const handleScan = () => {
    setError(null);
    setScanning(true);
    parent.postMessage({ pluginMessage: { type: 'SCAN_COLLECTIONS' } }, '*');
  };

  return (
    <div className="app">
      <header className="app-header">
        <span className="app-logo">Subliminal Relay</span>
        <span className="app-subtitle">Variable Exporter</span>
      </header>

      <nav className="tab-nav">
        <button
          className={`tab-btn ${activeTab === 'github' ? 'active' : ''}`}
          onClick={() => setActiveTab('github')}
        >
          GitHub
        </button>
        <button
          className={`tab-btn ${activeTab === 'zip' ? 'active' : ''}`}
          onClick={() => setActiveTab('zip')}
        >
          Download ZIP
        </button>
      </nav>

      <main className="app-content">
        {error && <div className="error-banner" style={{ marginBottom: 12 }}>{error}</div>}

        {activeTab === 'github' && (
          <GitHubExport result={scanResult} scanning={scanning} onScan={handleScan} />
        )}
        {activeTab === 'zip' && (
          <ZipExport result={scanResult} scanning={scanning} onScan={handleScan} />
        )}
      </main>
    </div>
  );
}

import React, { useState } from 'react';
import { Button, IconArrowLeft, IconPlus, SelectField, Toggle } from './ui';
import { RelaySettings, SavedConfig } from '../lib/settings';

interface Props {
  settings: RelaySettings;
  /** The saved repository, if one has been connected. */
  connection: SavedConfig;
  onBack: () => void;
  onConfirm: (settings: RelaySettings) => void;
  onAddSync: () => void;
  onDiagnostics: () => void;
}

export function Settings({ settings, connection, onBack, onConfirm, onAddSync, onDiagnostics }: Props) {
  // Edits are held until "Confirm changes".
  const [draft, setDraft] = useState(settings);
  const hasRepo = !!(connection.owner && connection.repo);

  return (
    <div className="screen">
      <header className="screen-head screen-head-tight">
        <Button variant="text" size="xsmall" className="back" onClick={onBack}>
          <IconArrowLeft size={16} />
          Back
        </Button>
        <h1>Settings</h1>
      </header>

      <div className="settings">
        <section>
          <div className="section-head">
            <h2>Syncing</h2>
            <Button variant="hollow" size="xsmall" icon={<IconPlus size={16} />} onClick={onAddSync}>
              Add sync
            </Button>
          </div>

          <div className="setting-list">
            <div className="setting">
              <div>
                <div className="setting-title">Local storage</div>
                <div className="setting-sub">Upload and download your changes manually.</div>
              </div>
              <Toggle
                label="Local storage"
                checked={draft.localStorage}
                onChange={(localStorage) => setDraft({ ...draft, localStorage })}
              />
            </div>

            {hasRepo && (
              <div className="setting">
                <div>
                  <div className="setting-title">{connection.repo} (Github)</div>
                  <div className="setting-sub">
                    {connection.owner}/{connection.repo} ({connection.branch})
                  </div>
                </div>
                <Toggle
                  label="Github sync"
                  checked={draft.githubSync}
                  onChange={(githubSync) => setDraft({ ...draft, githubSync })}
                />
              </div>
            )}
          </div>
        </section>

        <section>
          <div className="section-head">
            <h2>Relay settings</h2>
          </div>
          <div className="setting-list">
            <div className="setting setting-inline">
              <div className="setting-title">Language</div>
              <SelectField
                label="Language"
                value={draft.language}
                options={[{ value: 'en', label: 'English' }]}
                onChange={(language) => setDraft({ ...draft, language })}
              />
            </div>
            <div className="setting setting-inline">
              <div className="setting-title">Diagnostics</div>
              <Button variant="hollow" size="xsmall" onClick={onDiagnostics}>
                Open
              </Button>
            </div>
          </div>
        </section>
      </div>

      <div className="screen-actions">
        <Button block onClick={() => onConfirm(draft)}>
          Confirm changes
        </Button>
      </div>
    </div>
  );
}

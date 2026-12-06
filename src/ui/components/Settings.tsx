import React, { useState } from 'react';
import { BackButton, Button, IconGithub, IconPlus, SelectField, Toggle } from './ui';
import { Profile, StoredToken } from '../../types';
import { RelaySettings } from '../lib/settings';
import { profileName } from '../lib/profiles';

interface Props {
  settings: RelaySettings;
  profiles: Profile[];
  activeId: string | null;
  /** Remembered tokens by profile id, for showing when each will be deleted. */
  tokens: Record<string, StoredToken>;
  onBack: () => void;
  onConfirm: (settings: RelaySettings, activeId: string | null) => void;
  onAddSync: () => void;
  onDiagnostics: () => void;
  onRemoveProfile: (id: string) => void;
}

export function Settings({
  settings,
  profiles,
  activeId,
  tokens,
  onBack,
  onConfirm,
  onAddSync,
  onDiagnostics,
  onRemoveProfile,
}: Props) {
  // Edits are held until "Confirm changes".
  const [draft, setDraft] = useState(settings);
  const [draftActiveId, setDraftActiveId] = useState(activeId);

  // The toggles choose the active profile, so at most one is on. Switching the active one off
  // leaves none, which pauses syncing until a profile is made active again.
  const setActive = (id: string, on: boolean) => setDraftActiveId(on ? id : draftActiveId === id ? null : draftActiveId);

  return (
    <div className="screen">
      <header className="screen-head screen-head-tight">
        <BackButton onClick={onBack} />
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
            {profiles.length === 0 && <p className="hint">No sync profiles yet. Use Add sync to connect a repository.</p>}
            {profiles.map((p) => (
              <div className="setting setting-profile" key={p.id}>
                <IconGithub size={32} />
                <div className="setting-text">
                  <div className="setting-title">{profileName(p)}</div>
                  <div className="setting-sub">
                    {p.owner}/{p.repo} ({p.branch})
                  </div>
                </div>
                <Toggle label={`Sync with ${p.owner}/${p.repo}`} checked={draftActiveId === p.id} onChange={(on) => setActive(p.id, on)} />
              </div>
            ))}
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

        {profiles.length > 0 && (
          <section>
            <div className="section-head">
              <h2>Saved on this device</h2>
            </div>
            <div className="setting-list">
              {profiles.map((p) => (
                <div className="setting" key={p.id}>
                  <div className="setting-text">
                    <div className="setting-title">{profileName(p)}</div>
                    <div className="setting-sub">
                      {tokens[p.id]
                        ? `Token saved until ${new Date(tokens[p.id].expiresAt).toLocaleDateString()}.`
                        : 'Token not saved.'}
                    </div>
                  </div>
                  <Button variant="hollow" size="xsmall" onClick={() => onRemoveProfile(p.id)}>
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="screen-actions">
        <Button block onClick={() => onConfirm(draft, draftActiveId)}>
          Confirm changes
        </Button>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { GitHubConfig } from '../../types';
import { Button, Checkbox, ExternalLink, Scroll, TextField } from './ui';
import { PRIVACY_URL, TERMS_URL } from '../config';
import { loadTermsAccepted, saveTermsAccepted } from '../lib/settings';

interface Props {
  config: GitHubConfig;
  onChange: (config: GitHubConfig) => void;
  onContinue: () => void;
}

/**
 * Collects the repository details. The token is held in memory only (see `loadConfig`), so it is
 * asked for again each session; use a fine-grained token limited to this one repository with
 * "Contents: read and write".
 */
export function ConnectGitHub({ config, onChange, onContinue }: Props) {
  const [accepted, setAccepted] = useState(loadTermsAccepted);
  const set = (field: keyof GitHubConfig) => (value: string) => onChange({ ...config, [field]: value });

  const valid = !!(config.token && config.owner && config.repo && config.branch && config.filePath);

  const handleContinue = () => {
    saveTermsAccepted();
    onContinue();
  };

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Connect to Github</h1>
      </header>

      <Scroll>
        <div className="form">
          <TextField label="Personal access token" type="password" value={config.token} onChange={set('token')} />
          <TextField label="Owner" value={config.owner} onChange={set('owner')} />
          <div className="form-row">
            <TextField label="Repository" value={config.repo} onChange={set('repo')} />
            <TextField label="Branch" value={config.branch} onChange={set('branch')} />
          </div>
          <TextField label="File path" value={config.filePath} onChange={set('filePath')} />
        </div>

        <p className="hint">
          Files go in this folder. Your token stays in memory for this session only. Use a
          fine-grained token for one repository with “Contents: read and write”.
        </p>

        <Checkbox checked={accepted} onChange={setAccepted}>
          I’ve read and acknowledge Subliminal Design System LLC.’s{' '}
          <ExternalLink href={PRIVACY_URL}>Privacy Policy</ExternalLink> and agree to its{' '}
          <ExternalLink href={TERMS_URL}>Terms of Service</ExternalLink>
        </Checkbox>
      </Scroll>

      <div className="screen-actions">
        <Button block disabled={!valid || !accepted} onClick={handleContinue}>
          Continue
        </Button>
      </div>
    </div>
  );
}

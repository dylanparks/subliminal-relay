import React from 'react';
import { GitHubConfig } from '../../types';
import { BackButton, Button, Checkbox, Scroll, TextField } from './ui';
import { TOKEN_TTL_DAYS } from '../config';

interface Props {
  /** "Connect to Github" for a new profile, "Reconnect sync" for one already saved. */
  title: string;
  config: GitHubConfig;
  onChange: (config: GitHubConfig) => void;
  /** Keep the token on this device (figma.clientStorage) for TOKEN_TTL_DAYS. Off unless ticked. */
  remember: boolean;
  onRememberChange: (remember: boolean) => void;
  /** A remembered token was found but had expired, so the user needs to paste a new one. */
  tokenExpired: boolean;
  onContinue: () => void;
  onBack: () => void;
}

/**
 * Collects the repository details. By default the token is held in memory for the session only.
 * Ticking "Remember" saves it in Figma's per-user plugin storage on this device; use a fine-grained
 * token limited to one repository with "Contents: read and write".
 */
export function ConnectGitHub({
  title,
  config,
  onChange,
  remember,
  onRememberChange,
  tokenExpired,
  onContinue,
  onBack,
}: Props) {
  const set = (field: keyof GitHubConfig) => (value: string) => onChange({ ...config, [field]: value });
  const valid = !!(config.token && config.owner && config.repo && config.branch && config.filePath);

  return (
    <div className="screen">
      <header className="screen-head screen-head-tight">
        <BackButton onClick={onBack} />
        <h1>{title}</h1>
      </header>

      <Scroll>
        {tokenExpired && (
          <div className="banner banner-error" role="status">
            Your saved token expired and was removed. Paste a new one to continue.
          </div>
        )}

        <div className="form">
          <TextField
            label="Personal access token"
            type="password"
            value={config.token}
            onChange={set('token')}
            message={
              <>
                Use a fine-grained token for one repository, with Contents set to Read and write.{' '}
                {remember
                  ? 'It stays on this computer. Remove it any time with Disconnect in Settings.'
                  : 'It isn’t saved unless you tick Remember below.'}
              </>
            }
          />
          <TextField label="Owner" value={config.owner} onChange={set('owner')} />
          <div className="form-row">
            <TextField label="Repository" value={config.repo} onChange={set('repo')} />
            <TextField label="Branch" value={config.branch} onChange={set('branch')} />
          </div>
          <TextField label="File path" value={config.filePath} onChange={set('filePath')} />
        </div>

        <Checkbox checked={remember} onChange={onRememberChange}>
          Remember my token on this device for {TOKEN_TTL_DAYS} days
        </Checkbox>
      </Scroll>

      <div className="screen-actions">
        <Button block disabled={!valid} onClick={onContinue}>
          Continue
        </Button>
      </div>
    </div>
  );
}

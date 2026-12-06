import React from 'react';
import { Profile } from '../../types';
import { Button, ExternalLink, IconDownload, IconGithub } from './ui';
import { DOCS_URL, PRIVACY_URL, TERMS_URL } from '../config';
import { profileBranch, profileName } from '../lib/profiles';
import lockup from '../assets/relay-lockup.svg';
import mark from '../assets/relay-mark.svg';

interface Props {
  profiles: Profile[];
  activeId: string | null;
  /** Whether a token is available for this profile (remembered, or entered this session). */
  hasToken: (id: string) => boolean;
  onConnect: () => void;
  onLocal: () => void;
  onSync: (profile: Profile) => void;
  onReconnect: (profile: Profile) => void;
  onActivate: (profile: Profile) => void;
}

/**
 * Home. With no saved profile it offers the two ways to begin; once there are profiles it lists
 * them. The active profile's button is "Sync" while a token is available and "Reconnect" when one
 * has to be entered again; any other profile offers "Make active".
 */
export function GetStarted({ profiles, activeId, hasToken, onConnect, onLocal, onSync, onReconnect, onActivate }: Props) {
  return (
    <div className="screen screen-start">
      <div className="brand">
        <img className="brand-mark" src={mark} alt="" />
        <img className="brand-lockup" src={lockup} alt="Relay by Subliminal Design System" />
      </div>

      {profiles.length === 0 ? (
        <div className="start-actions">
          <Button block iconLeft={<IconGithub />} onClick={onConnect}>
            Connect to Github
          </Button>
          <Button block variant="hollow" iconLeft={<IconDownload />} onClick={onLocal}>
            Local Import/Export
          </Button>

          {DOCS_URL && (
            <p className="start-help">
              Need help getting started?
              <br />
              <ExternalLink href={DOCS_URL}>
                <strong>View documentation</strong>
              </ExternalLink>
            </p>
          )}
        </div>
      ) : (
        <div className="start-actions start-profiles">
          <ul className="profile-list">
            {profiles.map((p) => {
              const active = p.id === activeId;
              return (
                <li className={`profile${active ? ' is-active' : ''}`} key={p.id}>
                  <IconGithub size={32} />
                  <div className="profile-text">
                    <div className="profile-name">{profileName(p)}</div>
                    <div className="profile-branch">{profileBranch(p)}</div>
                  </div>
                  {active ? (
                    hasToken(p.id) ? (
                      <Button size="small" onClick={() => onSync(p)}>
                        Sync
                      </Button>
                    ) : (
                      <Button size="small" onClick={() => onReconnect(p)}>
                        Reconnect
                      </Button>
                    )
                  ) : (
                    <Button variant="text" size="xsmall" onClick={() => onActivate(p)}>
                      Make active
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>

          <Button variant="text" size="medium" className="btn-profile-add" onClick={onConnect}>
            Connect another profile
          </Button>
        </div>
      )}

      <p className="start-terms">
        © 2026 Subliminal Design System LLC. All rights reserved.
        <br />
        <ExternalLink href={TERMS_URL}>Terms of Service</ExternalLink> and{' '}
        <ExternalLink href={PRIVACY_URL}>Privacy Policy</ExternalLink>
      </p>
    </div>
  );
}

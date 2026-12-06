import React, { useState } from 'react';
import { Profile } from '../../types';
import { Button, ExternalLink, IconDownload, IconGithub } from './ui';
import { DOCS_URL, PRIVACY_URL, TERMS_URL } from '../config';
import { profileBranch, profileName } from '../lib/profiles';
import lockup from '../assets/relay-lockup.svg';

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

/** The two drawn shapes of the Relay mark (the front R, and the back shape). */
const FRONT_D =
  'M74.6525 16.5782C79.4454 16.5782 84.042 18.4825 87.4311 21.8715C90.8201 25.2606 92.7244 29.8572 92.7244 34.65C92.7243 37.9814 91.8028 41.2487 90.0627 44.0895C88.3226 46.9299 85.8311 49.2344 82.8638 50.7479L98.7045 68.325V68.6061L76.444 79.8224L64.8946 66.9184V85.6417L49.3527 93.4733L32.9011 85.1832V35.4508L66.5211 18.5086V18.5117C69.0432 17.2409 71.8284 16.5783 74.6525 16.5782Z';
const BACK_D =
  'M41.7514 0C46.5441 9.39186e-05 51.141 1.90442 54.5299 5.29335C55.4586 6.22208 56.2729 7.24328 56.9697 8.33265C54.5787 8.49602 52.239 9.13188 50.0903 10.2112L16.4506 27.1617V76.8941L0 68.6061V18.8727L33.62 1.93353C36.142 0.662845 38.9273 6.92552e-05 41.7514 0Z';

/** The intro plays the first time Home mounts after the plugin opens, not on every return to it. */
let introPlayed = false;

/**
 * Home. With no saved profile it offers the two ways to begin; once there are profiles it lists
 * them. The active profile's button is "Sync" while a token is available and "Reconnect" when one
 * has to be entered again; any other profile offers "Make active".
 */
export function GetStarted({ profiles, activeId, hasToken, onConnect, onLocal, onSync, onReconnect, onActivate }: Props) {
  // Blank first frame, then the mark, the wordmark, the buttons (staggered) and the footer text.
  const [intro] = useState(() => {
    const play = !introPlayed;
    introPlayed = true;
    return play;
  });

  return (
    <div className={`screen screen-start${intro ? ' intro' : ''}`}>
      <div className="brand">
        {/* Inline so the layers can be animated on their own; same paths as assets/relay-mark.svg. The
            mark is three stacked layers: the front R, the back shape, and the negative space between
            them, which is one layer-step (16.45, 8.29) from the back shape. During the intro the R
            appears first and "broadcasts": echo rings expand from it while the other two layers
            ripple out behind it. The middle layer is only a ghost, so the resting mark is unchanged. */}
        <svg className="brand-mark" viewBox="0 0 98.7045 93.4733" fill="none" aria-hidden="true">
          <g transform="translate(16.45 8.29)">
            <path className="mark-mid" d={BACK_D} fill="white" />
          </g>
          <path className="mark-echo mark-echo-1" d={FRONT_D} stroke="white" strokeWidth="1.2" />
          <path className="mark-echo mark-echo-2" d={FRONT_D} stroke="white" strokeWidth="1.2" />
          <path className="mark-front" d={FRONT_D} fill="white" />
          <path className="mark-back" d={BACK_D} fill="white" />
        </svg>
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

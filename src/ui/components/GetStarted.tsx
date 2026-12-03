import React from 'react';
import { Button, ExternalLink, IconDownload, IconLink } from './ui';
import { DOCS_URL, PRIVACY_URL, TERMS_URL } from '../config';
import lockup from '../assets/relay-lockup.svg';
import mark from '../assets/relay-mark.svg';

interface Props {
  onConnect: () => void;
  onLocal: () => void;
}

export function GetStarted({ onConnect, onLocal }: Props) {
  return (
    <div className="screen screen-start">
      <div className="brand">
        <img className="brand-mark" src={mark} alt="" />
        <img className="brand-lockup" src={lockup} alt="Relay by Subliminal Design System" />
      </div>

      <div className="start-actions">
        <Button block icon={<IconLink />} onClick={onConnect}>
          Connect to Github
        </Button>
        <Button block variant="hollow" icon={<IconDownload />} onClick={onLocal}>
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

      <p className="start-terms">
        © 2026 Subliminal Design System LLC. All rights reserved.
        <br />
        <ExternalLink href={TERMS_URL}>Terms of Service</ExternalLink> and{' '}
        <ExternalLink href={PRIVACY_URL}>Privacy Policy</ExternalLink>
      </p>
    </div>
  );
}

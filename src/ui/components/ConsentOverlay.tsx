import React, { useState } from 'react';
import { ConsentRecord } from '../../types';
import { Button, Checkbox, ExternalLink } from './ui';
import { LEGAL_VERSIONS, PRIVACY_URL, TERMS_URL } from '../config';
import mark from '../assets/relay-mark.svg';

interface Props {
  /** What the user accepted before, if anything; used to say which document changed. */
  previous: ConsentRecord | null;
  onAccept: () => void;
  onDecline: () => void;
}

/**
 * Full-screen and not dismissable: no close button, no Escape, and nothing else in the plugin is
 * mounted behind it, so no screen (or network call) can run until the user has accepted the
 * current versions of both documents.
 *
 * The two documents are deliberately separate and neither box is pre-ticked. The Terms of Service
 * is an agreement, so it is accepted; the Privacy Policy is a notice, so it is acknowledged.
 * Bundling them under one box would make the acknowledgement look like consent to processing.
 */
export function ConsentOverlay({ previous, onAccept, onDecline }: Props) {
  const [privacy, setPrivacy] = useState(false);
  const [terms, setTerms] = useState(false);

  const termsChanged = !!previous && previous.terms !== LEGAL_VERSIONS.terms;
  const privacyChanged = !!previous && previous.privacy !== LEGAL_VERSIONS.privacy;

  return (
    <div className="consent" role="dialog" aria-modal="true" aria-labelledby="consent-title">
      <img className="consent-mark" src={mark} alt="" />

      <div className="consent-body">
        <h1 id="consent-title">{previous ? 'Our terms have been updated' : 'Before you start'}</h1>
        <p>
          {previous
            ? 'Please review the latest versions and accept them to keep using Relay.'
            : 'Please review how Relay handles your data and the terms of using it.'}
        </p>

        <ul className="consent-docs">
          <li>
            <ExternalLink href={PRIVACY_URL}>Privacy Policy</ExternalLink>
            {privacyChanged && <span className="consent-tag">Updated</span>}
            <span className="consent-date">Relay terms last changed {LEGAL_VERSIONS.privacy}</span>
          </li>
          <li>
            <ExternalLink href={TERMS_URL}>Terms of Service</ExternalLink>
            {termsChanged && <span className="consent-tag">Updated</span>}
            <span className="consent-date">Relay terms last changed {LEGAL_VERSIONS.terms}</span>
          </li>
        </ul>

        <div className="consent-checks">
          <Checkbox checked={privacy} onChange={setPrivacy}>
            I have read the Privacy Policy.
          </Checkbox>
          <Checkbox checked={terms} onChange={setTerms}>
            I agree to the Terms of Service.
          </Checkbox>
        </div>
      </div>

      <div className="screen-actions">
        <Button block disabled={!privacy || !terms} onClick={onAccept}>
          Continue
        </Button>
        <Button variant="text" size="xsmall" onClick={onDecline}>
          Decline and close Relay
        </Button>
      </div>
    </div>
  );
}

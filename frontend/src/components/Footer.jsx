import React from 'react';
import { Link } from 'react-router-dom';
import {
  AUTHORITY_LABEL,
  BHARATLAS_VIEW_URL,
  CC0_URL,
  SCOPE_NOTE,
  WII_COPYRIGHT_URL,
} from '../content/site.js';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-copy">
          <p className="footer-attribution">
            Source:{' '}
            <a href={BHARATLAS_VIEW_URL} target="_blank" rel="noopener noreferrer">
              {AUTHORITY_LABEL}
            </a>{' '}
            —{' '}
            <a href={CC0_URL} target="_blank" rel="noopener noreferrer">
              CC0-1.0 Public Domain
            </a>{' '}
            &amp;{' '}
            <a href={WII_COPYRIGHT_URL} target="_blank" rel="noopener noreferrer">
              WII Policy
            </a>
            .
          </p>
          <p className="footer-disclaimer">{SCOPE_NOTE}</p>
        </div>
        <div className="footer-links">
          <Link to="/playground">Playground</Link>
          <Link to="/docs">API Docs</Link>
          <Link to="/guides">Guides</Link>
          <Link to="/status">Provenance</Link>
        </div>
      </div>
    </footer>
  );
}

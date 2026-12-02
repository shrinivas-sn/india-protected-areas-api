import React from 'react';
import { Link } from 'react-router-dom';
import identity from '../content/identity.json';
import {
  AUTHORITY_LABEL,
  BHARATLAS_VIEW_URL,
  CC0_URL,
  SCOPE_NOTE,
  WII_COPYRIGHT_URL,
} from '../content/site.js';

export default function Footer() {
  const { person, project } = identity;
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-grid">
          <div className="footer-meta">
            <p className="footer-builder">
              Built and maintained by <a href={person.url}>{person.name}</a>
            </p>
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

          <nav className="footer-nav" aria-label="Footer navigation">
            <p className="footer-nav-heading">Resources</p>
            <ul className="footer-nav-list">
              <li>
                <Link to="/about">About &amp; contact</Link>
              </li>
              <li>
                <Link to="/playground">Playground</Link>
              </li>
              <li>
                <Link to="/docs">API Docs</Link>
              </li>
              <li>
                <Link to="/guides">Guides</Link>
              </li>
              <li>
                <Link to="/status">Provenance</Link>
              </li>
              <li>
                <a href={project.repo} target="_blank" rel="noopener noreferrer">
                  Source on GitHub
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}

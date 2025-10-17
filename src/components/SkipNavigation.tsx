/**
 * Skip Navigation Component
 * Provides keyboard users with links to jump to main content
 * WCAG 2.2 Success Criterion 2.4.1 (Bypass Blocks)
 */

'use client';

import Link from 'next/link';
import { FocusManager } from '@/lib/accessibility';

interface SkipLink {
  href: string;
  label: string;
}

const skipLinks: SkipLink[] = [
  { href: '#main-content', label: 'Skip to main content' },
  { href: '#navigation', label: 'Skip to navigation' },
  { href: '#search', label: 'Skip to search' },
];

export function SkipNavigation() {
  return (
    <div className="skip-navigation">
      {skipLinks.map((link) => (
        <a
          key={link.href}
          href={link.href}
          className="skip-link"
          onClick={(e) => {
            e.preventDefault();
            const target = document.querySelector(link.href);
            if (target instanceof HTMLElement) {
              target.setAttribute('tabindex', '-1');
              FocusManager.setFocus(target, 0);
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }}
        >
          {link.label}
        </a>
      ))}

      <style jsx>{`
        .skip-navigation {
          position: relative;
          z-index: 9999;
        }

        .skip-link {
          position: absolute;
          top: -100px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 9999;
          padding: 12px 24px;
          background: #1e40af;
          color: white;
          text-decoration: none;
          font-weight: 600;
          font-size: 16px;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
          transition: top 0.2s ease-in-out;
          white-space: nowrap;
        }

        .skip-link:focus {
          top: 16px;
          outline: 3px solid #60a5fa;
          outline-offset: 2px;
        }

        .skip-link:hover {
          background: #1e3a8a;
        }
      `}</style>
    </div>
  );
}

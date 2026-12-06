import { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { type Lang, UI_COPY } from '../data/content';

interface NavbarProps {
  lang: Lang;
  onToggleLang: (next: Lang) => void;
}

export function Navbar({ lang, onToggleLang }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const copy = UI_COPY[lang].nav;

  const navItems = [
    { href: '#architecture', label: copy.arch },
    { href: '#benchmark', label: copy.bench },
    { href: '#quickstart', label: copy.quickstart },
    { href: '#samples', label: copy.samples },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--rule)] bg-[var(--bg-canvas)]/94 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a
          href="#"
          id="nav-brand"
          className="flex shrink-0 items-center gap-2.5 text-[var(--ink)] transition-opacity hover:opacity-80"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="32" height="32" rx="6" fill="#1A1916" />
            <path
              d="M16 5.5L24.5 9V15.3C24.5 20.8 20.9 25.1 16 26.5C11.1 25.1 7.5 20.8 7.5 15.3V9L16 5.5Z"
              stroke="#42B3A1"
              strokeWidth="1.9"
              fill="#12564D"
              fillOpacity="0.65"
            />
            <path
              d="M12.5 16L15 18.5L19.8 13.4"
              stroke="#F4F1EA"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-display text-xl font-semibold tracking-tight text-[var(--ink)]">
            AgentShield
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div
            role="group"
            aria-label="Language switch"
            className="inline-flex rounded-md border border-[var(--rule)] bg-[var(--bg-sheet)] p-0.5 font-mono text-[11px] sm:text-xs"
          >
            <button
              id="lang-en-btn"
              type="button"
              onClick={() => onToggleLang('en')}
              className={`state-transition rounded px-2 py-1 ${
                lang === 'en'
                  ? 'bg-[var(--ink)] text-[var(--bg-sheet)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              EN
            </button>
            <button
              id="lang-vi-btn"
              type="button"
              onClick={() => onToggleLang('vi')}
              className={`state-transition rounded px-2 py-1 ${
                lang === 'vi'
                  ? 'bg-[var(--ink)] text-[var(--bg-sheet)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              VI
            </button>
          </div>

          <a
            id="nav-github-link"
            href={SITE_CONFIG.GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden rounded-md border border-[var(--rule)] bg-[var(--bg-sheet)] px-3 py-1.5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-recessed)] sm:inline-flex"
          >
            {copy.github}
          </a>

          <a
            id="nav-livelab-btn"
            href={SITE_CONFIG.LIVE_LAB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-[var(--accent-shield)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-shield-hover)] sm:px-3.5 sm:text-sm"
          >
            <span>{copy.liveLab}</span>
            <ArrowUpRight className="hover-shift-child h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>

          <button
            id="nav-mobile-toggle"
            type="button"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-md border border-[var(--rule)] bg-[var(--bg-sheet)] p-1.5 text-[var(--ink)] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--rule)] bg-[var(--bg-sheet)] px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-2.5">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-1 text-sm font-medium text-[var(--ink)]"
              >
                {item.label}
              </a>
            ))}
            <a
              href={SITE_CONFIG.GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1 text-sm font-medium text-[var(--ink-muted)]"
            >
              {copy.github} ↗
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}

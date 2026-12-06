import { ArrowUpRight } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { type Lang, UI_COPY } from '../data/content';

interface FooterProps {
  lang: Lang;
}

export function Footer({ lang }: FooterProps) {
  const copy = UI_COPY[lang].footer;

  return (
    <footer className="border-t border-[var(--rule)] bg-[var(--bg-recessed)]/55 py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <div className="font-display text-lg font-semibold text-[var(--ink)]">
            AgentShield
          </div>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">{copy.tagline}</p>
          <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
            {copy.hostingNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[var(--ink-muted)]">
          <a
            href={SITE_CONFIG.GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--ink)] hover:underline"
          >
            GitHub <ArrowUpRight className="h-3 w-3" />
          </a>
          <a
            href={SITE_CONFIG.PLUGIN_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--ink)] hover:underline"
          >
            MCP Plugin <ArrowUpRight className="h-3 w-3" />
          </a>
          <a
            href={SITE_CONFIG.PAPER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--ink)] hover:underline"
          >
            Paper Draft <ArrowUpRight className="h-3 w-3" />
          </a>
          <a
            href={SITE_CONFIG.LIVE_LAB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[var(--accent-shield)] hover:underline"
          >
            Live Security Lab <ArrowUpRight className="h-3 w-3" />
          </a>
          <span className="font-mono text-[11px]">{copy.license}</span>
        </div>
      </div>
    </footer>
  );
}

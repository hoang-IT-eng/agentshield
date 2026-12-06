import { ArrowUpRight } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { type Lang, UI_COPY } from '../data/content';

interface FooterProps {
  lang: Lang;
}

export function Footer({ lang }: FooterProps) {
  const copy = UI_COPY[lang].footer;

  return (
    <footer className="border-t border-[#E4E4DE] bg-white py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <div className="font-display text-base font-semibold text-[#111315]">
            AgentShield
          </div>
          <p className="mt-1 text-xs text-[#4B5563]">{copy.tagline}</p>
          <p className="mt-1 font-mono text-[11px] text-[#6B7280]">{copy.hostingNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#4B5563]">
          <a
            href={SITE_CONFIG.GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#111315]"
          >
            GitHub <ArrowUpRight className="h-3 w-3" />
          </a>
          <a
            href={SITE_CONFIG.PLUGIN_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#111315]"
          >
            MCP Plugin <ArrowUpRight className="h-3 w-3" />
          </a>
          <a
            href={SITE_CONFIG.LIVE_LAB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#0F766E] hover:text-[#115E59]"
          >
            Live Security Lab <ArrowUpRight className="h-3 w-3" />
          </a>
          <span className="font-mono text-[11px] text-[#6B7280]">{copy.license}</span>
        </div>
      </div>
    </footer>
  );
}

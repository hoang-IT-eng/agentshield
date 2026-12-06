import { SITE_CONFIG } from '../config';
import type { Copy, Lang } from '../data/copy';

interface Props {
  t: Copy;
  lang: Lang;
  onLang: (l: Lang) => void;
}

export function Navbar({ t, lang, onLang }: Props) {
  return (
    <header className="nav">
      <a href="/" className="nav-brand">
        AgentShield
      </a>
      <nav aria-label="Primary" className="nav-links">
        <a href="#benchmark" className="nav-sec">
          {t.nav.bench}
        </a>
        <a href="#quickstart" className="nav-sec">
          {t.nav.start}
        </a>
        <a href={SITE_CONFIG.GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
          {t.nav.source} ↗
        </a>
        <a href={SITE_CONFIG.LIVE_LAB_URL} target="_blank" rel="noopener noreferrer">
          {t.nav.lab} ↗
        </a>
        <span className="nav-lang" role="group" aria-label={t.nav.langLabel}>
          <button type="button" aria-pressed={lang === 'en'} onClick={() => onLang('en')} lang="en">
            EN
          </button>
          <span aria-hidden="true">/</span>
          <button type="button" aria-pressed={lang === 'vi'} onClick={() => onLang('vi')} lang="vi">
            VI
          </button>
        </span>
      </nav>
    </header>
  );
}

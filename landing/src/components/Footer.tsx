import { SITE_CONFIG } from '../config';
import { Wipe } from './Wipe';
import type { Copy } from '../data/copy';

export function Footer({ t }: { t: Copy }) {
  return (
    <footer className="ft" data-wipe="ltr" data-wipe-end="doc">
      <Wipe mode="ltr" bg="var(--bone)" />
      <div className="wrap ft-in">
        <p className="ft-line">{t.footer.line}</p>
        <p className="links">
          <a href={SITE_CONFIG.GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          <a href={SITE_CONFIG.PAPER_URL} target="_blank" rel="noopener noreferrer">{t.footer.paper} ↗</a>
          <a href={SITE_CONFIG.THREAT_MODEL_URL} target="_blank" rel="noopener noreferrer">{t.footer.threat} ↗</a>
          <a href={SITE_CONFIG.PLUGIN_DOCS_URL} target="_blank" rel="noopener noreferrer">{t.footer.plugin} ↗</a>
          <a href={SITE_CONFIG.LIVE_LAB_URL} target="_blank" rel="noopener noreferrer">Lab ↗</a>
        </p>
      </div>
    </footer>
  );
}

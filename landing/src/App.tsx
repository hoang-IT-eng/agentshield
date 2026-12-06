import { useState } from 'react';
import { ArchitectureSection } from './components/ArchitectureSection';
import { BenchmarkSection } from './components/BenchmarkSection';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { QuickstartSection } from './components/QuickstartSection';
import { SampleLabSection } from './components/SampleLabSection';
import { type Lang } from './data/content';

export function App() {
  const [lang, setLang] = useState<Lang>('en');
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const isHomeRoute = pathname === '/' || pathname === '/index.html';

  if (!isHomeRoute) {
    return (
      <div className="min-h-screen">
        <Navbar lang={lang} onToggleLang={setLang} />
        <main className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
          <div className="border-y border-[var(--rule-strong)] py-10">
            <p className="font-mono text-xs text-[var(--ink-muted)]">
              HTTP 404 · {pathname}
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold text-[var(--ink)] sm:text-4xl">
              {lang === 'en'
                ? 'This specimen route was not found in the archive.'
                : 'Không tìm thấy đường dẫn này trong tài liệu AgentShield.'}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[var(--ink-muted)]">
              {lang === 'en'
                ? 'Return to the main monograph to inspect L1–L5 defenses, IPI-Bench empirical tables, MCP plugin configs, and sample attack files.'
                : 'Quay về trang chính để xem kiến trúc L1–L5, số liệu IPI-Bench, cấu hình MCP Plugin và các mẫu tấn công thực tế.'}
            </p>
            <a
              href="/"
              className="mt-6 inline-flex items-center rounded-md bg-[var(--accent-shield)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-shield-hover)]"
            >
              {lang === 'en' ? 'Return Home' : 'Về Trang Chủ'}
            </a>
          </div>
        </main>
        <Footer lang={lang} />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar lang={lang} onToggleLang={setLang} />
      <main>
        <Hero lang={lang} />
        <ArchitectureSection lang={lang} />
        <BenchmarkSection lang={lang} />
        <QuickstartSection lang={lang} />
        <SampleLabSection lang={lang} />
      </main>
      <Footer lang={lang} />
    </div>
  );
}

export default App;

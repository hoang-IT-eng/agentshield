import { useEffect, useState } from 'react';
import { Bench } from './components/Bench';
import { Footer } from './components/Footer';
import { Intercept } from './components/Intercept';
import { Navbar } from './components/Navbar';
import { Quickstart } from './components/Quickstart';
import { Specimens } from './components/Specimens';
import { COPY, type Lang } from './data/copy';
import { usePrefersReducedMotion, useSeams } from './hooks/motion';

export function App() {
  const [lang, setLang] = useState<Lang>('en');
  const reduced = usePrefersReducedMotion();
  const t = COPY[lang];
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const isHome = pathname === '/' || pathname === '/index.html';

  useSeams(!reduced && isHome);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  if (!isHome) {
    return (
      <>
        <Navbar t={t} lang={lang} onLang={setLang} />
        <main className="nf">
          <p className="nf-path">404 · {pathname}</p>
          <h1 className="sec-h">{t.notFound.title}</h1>
          <p className="links">
            <a href="/">{t.notFound.back} →</a>
          </p>
        </main>
        <Footer t={t} />
      </>
    );
  }

  return (
    <>
      <Navbar t={t} lang={lang} onLang={setLang} />
      <main>
        <Intercept t={t} reduced={reduced} />
        <Bench t={t} reduced={reduced} />
        <Quickstart t={t} />
        <Specimens t={t} lang={lang} />
      </main>
      <Footer t={t} />
    </>
  );
}

export default App;

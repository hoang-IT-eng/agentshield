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

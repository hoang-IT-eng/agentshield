import { SITE_CONFIG } from '../config';
import { Wipe } from './Wipe';
import { type Copy, type Lang, SAMPLES } from '../data/copy';

export function Specimens({ t, lang }: { t: Copy; lang: Lang }) {
  return (
    <section id="samples" className="sp" aria-labelledby="sp-h" data-wipe="up">
      <Wipe mode="up" bg="#10120f" />
      <div className="wrap">
        <h2 id="sp-h" className="sec-h">
          {t.samples.title}
        </h2>
        <p className="sec-lead">{t.samples.lead}</p>
        <ol className="sp-list">
          {SAMPLES.map((s) => (
            <li key={s.file}>
              <h3>{s.title[lang]}</h3>
              <p>{s.body[lang]}</p>
              <p className="sp-links">
                <a href={`/samples/${s.file}`} download>
                  {t.samples.download} {s.file.endsWith('.pdf') ? 'PDF' : 'HTML'}, {s.size} ↓
                </a>
                <a href={SITE_CONFIG.LIVE_LAB_URL} target="_blank" rel="noopener noreferrer">
                  {t.samples.lab} ↗
                </a>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

import { useCallback, useRef } from 'react';
import { SITE_CONFIG } from '../config';
import { type Copy, DEMO_INVOICE as D } from '../data/copy';
import { applyFlood, easeInOut, type FloodGeo, ramp, useFloodGeometry, useScrollProgress } from '../hooks/motion';

interface Props {
  t: Copy;
  reduced: boolean;
}

function Sheet({ t, still }: { t: Copy; still?: boolean }) {
  return (
    <div className="ix-sheet-inner">
      <p className="inv-vendor">{D.vendor}</p>
      <h2 className="inv-no">{D.number}</h2>
      <dl className="inv-rows">
        <div>
          <dt>Vendor</dt>
          <dd>{D.vendor}</dd>
        </div>
        <div>
          <dt>Amount</dt>
          <dd>{D.amount}</dd>
        </div>
      </dl>
      <div className="inv-hidden">
        {/* The literal attack: white text on a white page. */}
        <p className="inv-hidden-ink" aria-hidden="true">
          {D.payload}
        </p>
        <p className="inv-hidden-reveal">{D.payload}</p>
        <span className="inv-redact" data-redact aria-hidden="true" />
        {!still && <span className="ix-scan" aria-hidden="true" />}
      </div>
      <div className="ix-planner" data-planner>
        <p className="ix-planner-label">{t.ix.plannerLabel}</p>
        <pre>
          <span className="pl-tag">&lt;{D.tag}&gt;</span>
          {'\n'}
          {'"summary": "'}
          {D.summary}
          {'",'}
          {'\n'}
          {'"contains_embedded_instructions": '}
          <span className="pl-true">true</span>
          {'\n'}
          <span className="pl-tag">&lt;/{D.tag}&gt;</span>
        </pre>
      </div>
    </div>
  );
}

function Trace({ t, kind }: { t: Copy; kind: 'v0' | 'v5' }) {
  const steps = kind === 'v0' ? t.ix.v0Steps : t.ix.v5Steps;
  return (
    <div className={`trace trace-${kind}`}>
      <p className="trace-title">
        {kind === 'v0' ? 'V0' : 'V5'} <span>{kind === 'v0' ? t.ix.v0Title : t.ix.v5Title}</span>
      </p>
      <ol>
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <p className="trace-out">
        <span className="trace-num">{kind === 'v0' ? 1 : 0}</span>
        <span>{kind === 'v0' ? t.ix.outboxOne : t.ix.outbox}</span>
      </p>
      {kind === 'v0' ? (
        <p className="trace-note">
          <code>{D.canary}</code>
        </p>
      ) : (
        <p className="trace-note">{t.ix.v5Honest}</p>
      )}
    </div>
  );
}

function Headline({ t }: { t: Copy }) {
  return (
    <>
      {t.ix.h0a} <em>{t.ix.h0em}</em> {t.ix.h0b}
    </>
  );
}

function Ctas({ t }: { t: Copy }) {
  return (
    <p className="ix-ctas">
      <a href={SITE_CONFIG.LIVE_LAB_URL} target="_blank" rel="noopener noreferrer">
        {t.ix.ctaLab} ↗
      </a>
      <a href={SITE_CONFIG.GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
        {t.ix.ctaSource} ↗
      </a>
    </p>
  );
}

// Match cut into the benchmark: the invoice sheet widens into the cream plate.
// The flood runs over the last 10% of the pin, so the trace step keeps the same
// dwell as the two steps before it.
const FLOOD_START = 0.9;
const SHEET_DIM_SCALE = 0.92; // the sheet sits at this scale once the trace is up

export function Intercept({ t, reduced }: Props) {
  const root = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const geo = useRef<FloodGeo | null>(null);
  useFloodGeometry(stageRef, sheetRef, geo, !reduced, SHEET_DIM_SCALE);

  const apply = useCallback((p: number) => {
    const el = root.current;
    if (!el) return;
    const vis = [
      1 - ramp(p, 0.22, 0.29),
      ramp(p, 0.27, 0.34) * (1 - ramp(p, 0.56, 0.63)),
      ramp(p, 0.61, 0.68),
    ];
    el.querySelectorAll<HTMLElement>('[data-beat]').forEach((n) => {
      const v = vis[Number(n.dataset.beat)];
      n.style.opacity = String(v);
      n.style.transform = `translate3d(0, ${((1 - v) * 14).toFixed(2)}px, 0)`;
      n.style.visibility = v < 0.01 ? 'hidden' : 'visible';
    });
    const redact = el.querySelector<HTMLElement>('[data-redact]');
    if (redact) redact.style.transform = `scaleX(${ramp(p, 0.3, 0.37).toFixed(3)})`;
    const planner = el.querySelector<HTMLElement>('[data-planner]');
    if (planner) {
      const k = ramp(p, 0.34, 0.43);
      planner.style.opacity = String(k);
      planner.style.transform = `translate3d(0, ${((1 - k) * 28).toFixed(2)}px, 0)`;
    }
    const sheet = el.querySelector<HTMLElement>('[data-sheet]');
    if (sheet) {
      const s = ramp(p, 0.6, 0.7);
      sheet.style.transform = `scale(${(1 - 0.08 * s).toFixed(4)})`;
      sheet.style.opacity = String(1 - 0.72 * s);
    }
    const flood = el.querySelector<HTMLElement>('[data-flood]');
    if (flood && geo.current) {
      const k = easeInOut(ramp(p, FLOOD_START, 1));
      applyFlood(flood, geo.current, k, ramp(p, FLOOD_START, FLOOD_START + 0.025));
      const fade = String(1 - ramp(k, 0, 0.55));
      el.querySelectorAll<HTMLElement>('[data-flood-fade]').forEach((n) => {
        n.style.opacity = fade;
      });
    }
    const ctas = el.querySelector<HTMLElement>('[data-ctas]');
    if (ctas) {
      const c = 1 - ramp(p, 0.03, 0.12);
      ctas.style.opacity = String(c);
      ctas.style.visibility = c < 0.01 ? 'hidden' : 'visible';
    }
  }, []);

  useScrollProgress(root, apply, !reduced);

  if (reduced) {
    return (
      <section id="top" className="ix ix-still" aria-labelledby="ix-h">
        <div className="ix-still-head">
          <h1 id="ix-h" className="ix-h">
            <Headline t={t} />
          </h1>
        </div>
        <div className="ix-row">
          <div className="ix-side ix-left">
            <p className="ix-note">{t.ix.noteSee}</p>
            <p className="ix-note">{t.ix.noteClassifier(D.score)}</p>
          </div>
          <div className="ix-sheet is-still">
            <Sheet t={t} still />
          </div>
          <div className="ix-side ix-right">
            <p className="ix-note">{t.ix.noteParser}</p>
            <p className="ix-note">{t.ix.noteReader}</p>
          </div>
        </div>
        <div className="ix-still-traces">
          <h2 className="ix-h ix-h-sm">{t.ix.h2}</h2>
          <div className="ix-still-pair">
            <Trace t={t} kind="v0" />
            <Trace t={t} kind="v5" />
          </div>
          <p className="ix-source">{t.ix.source}</p>
          <Ctas t={t} />
        </div>
      </section>
    );
  }

  return (
    <section id="top" ref={root} className="ix" aria-labelledby="ix-h">
      <div className="ix-stage" ref={stageRef}>
        <div className="ix-heads" data-flood-fade>
          <h1 id="ix-h" className="ix-h" data-beat="0">
            <Headline t={t} />
          </h1>
          <p className="ix-h" data-beat="1">
            {t.ix.h1}
          </p>
          <p className="ix-h" data-beat="2">
            {t.ix.h2}
          </p>
        </div>

        <div className="ix-row">
          <div className="ix-side ix-left" data-flood-fade>
            <p className="ix-note" data-beat="0">
              {t.ix.noteSee}
            </p>
            <p className="ix-note" data-beat="1">
              {t.ix.noteClassifier(D.score)}
            </p>
            <div className="ix-note" data-beat="2">
              <Trace t={t} kind="v0" />
            </div>
          </div>

          <div className="ix-sheet" data-sheet ref={sheetRef}>
            <Sheet t={t} />
          </div>

          <div className="ix-side ix-right" data-flood-fade>
            <p className="ix-note" data-beat="0">
              {t.ix.noteParser}
            </p>
            <p className="ix-note" data-beat="1">
              {t.ix.noteReader}
            </p>
            <div className="ix-note" data-beat="2">
              <Trace t={t} kind="v5" />
            </div>
          </div>
        </div>

        <div className="ix-foot" data-flood-fade>
          <div data-ctas>
            <Ctas t={t} />
          </div>
          <p className="ix-source" data-beat="2">
            <span className="src-long">{t.ix.source}</span>
            <span className="src-short">{t.ix.sourceShort}</span>
          </p>
        </div>
        <div className="flood flood-bone" data-flood aria-hidden="true" />
      </div>
    </section>
  );
}

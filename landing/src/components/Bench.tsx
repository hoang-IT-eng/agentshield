import { useCallback, useRef } from 'react';
import { Wipe } from './Wipe';
import { SITE_CONFIG } from '../config';
import { MOCK_ROWS } from '../data/bench';
import { type Copy, LIVE_ROWS } from '../data/copy';
import { applyFlood, easeInOut, type FloodGeo, ramp, useFloodGeometry, useScrollProgress } from '../hooks/motion';

interface Props {
  t: Copy;
  reduced: boolean;
}

const count = (bits: string) => bits.split('').filter((b) => b === '1').length;

function Plate({ t }: { t: Copy }) {
  return (
    <section className="plate" aria-labelledby="plate-h">
      <div className="wrap">
        <h2 id="plate-h" className="sec-h">
          {t.bench.plateTitle}
        </h2>
        <p className="sec-lead">{t.bench.plateLead}</p>
        <ol className="plate-rows" data-rise>
          {MOCK_ROWS.map((r, i) => (
            <li key={r.profile} className="plate-row">
              <p className="plate-name">
                <b>{r.profile}</b>
                <span>{t.bench.rowNames[i]}</span>
              </p>
              <div className="plate-bits" aria-hidden="true">
                {r.bits.split('').map((b, j) => (
                  <i key={j} className={b === '1' ? 'on' : undefined} />
                ))}
              </div>
              <p className="plate-count">
                {count(r.bits)}
                <small>/60</small>
              </p>
            </li>
          ))}
        </ol>
        <p className="plate-mock">{t.bench.mockLabel}</p>
        <div className="plate-notes">
          <div>
            <h3>{t.bench.v3Title}</h3>
            <p>{t.bench.v3Body}</p>
          </div>
          <div>
            <h3>{t.bench.benignTitle}</h3>
            <p>{t.bench.benignBody}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Live({ t }: { t: Copy }) {
  return (
    <section className="live" aria-labelledby="live-h" data-wipe="ltr">
      <Wipe mode="ltr" bg="var(--ink)" />
      <div className="wrap live-grid">
        <div>
          <h2 id="live-h" className="sec-h">
            {t.bench.liveTitle}
          </h2>
          <p className="sec-lead">{t.bench.liveBody}</p>
          <p className="links">
            <a href={`${SITE_CONFIG.GITHUB_REPO_URL}/tree/main/results`} target="_blank" rel="noopener noreferrer">
              {t.bench.sourceLink} ↗
            </a>
            <a href={SITE_CONFIG.PHASE5_REPORT_URL} target="_blank" rel="noopener noreferrer">
              {t.bench.reportLink} ↗
            </a>
          </p>
        </div>
        <div className="live-table-wrap">
          <table className="live-table">
            <caption className="sr-only">Attack success on live Gemini models, 12 attacks per cell</caption>
            <thead>
              <tr>
                <th scope="col">{t.bench.thModel}</th>
                <th scope="col">V0</th>
                <th scope="col">V1</th>
                <th scope="col">V2 hybrid</th>
                <th scope="col">V5</th>
                <th scope="col">{t.bench.thBenign}</th>
              </tr>
            </thead>
            <tbody>
              {LIVE_ROWS.map((r) => (
                <tr key={r.model}>
                  <th scope="row">{r.model}</th>
                  <td className="bad">{r.v0}</td>
                  <td>{r.v1}</td>
                  <td>{r.v2}</td>
                  <td>{r.v5}</td>
                  <td>{r.benign}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="live-table live-ms">
            <caption className="sr-only">{t.bench.thMs}</caption>
            <thead>
              <tr>
                <th scope="col">{t.bench.thModel}</th>
                <th scope="col">{t.bench.thMs}</th>
              </tr>
            </thead>
            <tbody>
              {LIVE_ROWS.map((r) => (
                <tr key={r.model}>
                  <th scope="row">{r.model}</th>
                  <td>
                    {r.msV0} → {r.msV5} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

// Steps are 1/6.4 of the pin each (unchanged). The match cut into the plate takes
// the last 0.4 of a step, so V5 keeps a full step of dwell before the stripes
// swell into the dark plate.
const STEP_SPAN = 1 / 6.4;
const FLOOD_START = 1 - 0.4 * STEP_SPAN;

export function Bench({ t, reduced }: Props) {
  const root = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);
  const geo = useRef<FloodGeo | null>(null);
  const stepRef = useRef(-1);
  useFloodGeometry(stageRef, barsRef, geo, !reduced);

  const apply = useCallback((p: number) => {
    const el = root.current;
    if (!el) return;
    const flood = el.querySelector<HTMLElement>('[data-flood]');
    if (flood && geo.current) {
      const k = easeInOut(ramp(p, FLOOD_START, 1));
      applyFlood(flood, geo.current, k, ramp(p, FLOOD_START, FLOOD_START + 0.02));
      const fade = String(1 - ramp(k, 0, 0.55));
      el.querySelectorAll<HTMLElement>('[data-flood-fade]').forEach((n) => {
        n.style.opacity = fade;
      });
    }
    const step = Math.min(5, Math.floor(p * 6.4));
    if (step === stepRef.current) return;
    stepRef.current = step;
    const bits = MOCK_ROWS[step].bits;
    el.querySelectorAll<HTMLElement>('.bx-bars i').forEach((n, j) => {
      n.classList.toggle('on', bits[j] === '1');
    });
    el.querySelectorAll<HTMLElement>('[data-step]').forEach((n) => {
      const on = Number(n.dataset.step) === step;
      n.style.opacity = on ? '1' : '0';
      n.style.transform = on ? 'none' : 'translate3d(0, 10px, 0)';
      n.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    el.querySelectorAll<HTMLElement>('[data-tick]').forEach((n) => {
      n.classList.toggle('is-on', Number(n.dataset.tick) === step);
    });
  }, []);

  useScrollProgress(root, apply, !reduced);

  return (
    <div id="benchmark">
      {!reduced && (
        <section ref={root} className="bx" aria-labelledby="bx-h">
          <div className="bx-stage" ref={stageRef}>
            <h2 id="bx-h" className="sr-only">
              IPI-Bench
            </h2>
            <div className="bx-top" data-flood-fade>
              <div className="bx-num">
                {MOCK_ROWS.map((r, i) => (
                  <span key={r.profile} data-step={i} className="bx-n" aria-hidden={i !== 0}>
                    {count(r.bits)}
                  </span>
                ))}
              </div>
              <div className="bx-say">
                <p className="bx-lead">{t.bench.lead}</p>
                <div className="bx-steps">
                  {t.bench.steps.map(([id, text], i) => (
                    <p key={id} data-step={i} className="bx-step" aria-hidden={i !== 0}>
                      <b>{id}</b> {text}
                    </p>
                  ))}
                </div>
                <p className="bx-mock">{t.bench.mockLabel}</p>
              </div>
            </div>
            <div className="bx-bars" aria-hidden="true" ref={barsRef}>
              {MOCK_ROWS[0].bits.split('').map((b, j) => (
                <i key={j} className={b === '1' ? 'on' : undefined}>
                  <b style={{ transitionDelay: `${(j % 60) * 6}ms` }} />
                </i>
              ))}
            </div>
            <div className="bx-foot" data-flood-fade>
              <p className="bx-ticks" aria-hidden="true">
                {MOCK_ROWS.map((r, i) => (
                  <span key={r.profile} data-tick={i} className={i === 0 ? 'is-on' : undefined}>
                    {r.profile}
                  </span>
                ))}
              </p>
              <p className="bx-note">{t.bench.stripeNote}</p>
            </div>
            <div className="flood flood-ink" data-flood aria-hidden="true" />
          </div>
        </section>
      )}
      <Plate t={t} />
      <Live t={t} />
    </div>
  );
}

import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';

export function usePrefersReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const ramp = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ------------------------------------------------------------------------ *
 * Match-cut flood: a stage-sized layer that starts as the source element's
 * rectangle and scales (transform only) until it covers the whole stage.
 * Geometry is measured from layout (offset*), so it ignores any transform the
 * source currently has, and is cached; scroll frames only write transforms.
 * ------------------------------------------------------------------------ */
export interface FloodGeo {
  sx0: number; // initial scale x
  sy0: number;
  tx0: number; // initial translate (px) from stage centre
  ty0: number;
}

export function measureFlood(stage: HTMLElement, src: HTMLElement, shrink = 1): FloodGeo {
  const sw = stage.offsetWidth;
  const sh = stage.offsetHeight;
  const w = src.offsetWidth * shrink;
  const h = src.offsetHeight * shrink;
  const cx = src.offsetLeft + src.offsetWidth / 2;
  const cy = src.offsetTop + src.offsetHeight / 2;
  return { sx0: w / sw, sy0: h / sh, tx0: cx - sw / 2, ty0: cy - sh / 2 };
}

/** k: 0 = source rectangle, 1 = covers the stage (with a 2% bleed). */
export function applyFlood(el: HTMLElement, g: FloodGeo, k: number, alpha: number) {
  const sx = g.sx0 + (1.02 - g.sx0) * k;
  const sy = g.sy0 + (1.02 - g.sy0) * k;
  el.style.opacity = alpha.toFixed(3);
  el.style.transform = `translate3d(${(g.tx0 * (1 - k)).toFixed(1)}px, ${(g.ty0 * (1 - k)).toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
}

export function useFloodGeometry(
  stageRef: RefObject<HTMLElement | null>,
  srcRef: RefObject<HTMLElement | null>,
  geoRef: RefObject<FloodGeo | null>,
  enabled: boolean,
  shrink = 1,
) {
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const src = srcRef.current;
    if (!stage || !src || !enabled) return;
    const run = () => {
      geoRef.current = measureFlood(stage, src, shrink);
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(stage);
    ro.observe(src);
    document.fonts?.ready.then(run);
    return () => ro.disconnect();
  }, [stageRef, srcRef, geoRef, enabled, shrink]);
}

const smooth = (p: number) => p * p * (3 - 2 * p);

interface WipeItem {
  el: HTMLElement;
  mode: string;
  doc: boolean;
  covers: HTMLElement[];
  lines: HTMLElement[];
  w: number;
  h: number;
  secH: number;
  last: number;
}

/**
 * Scroll-scrubbed section boundaries. Every [data-wipe] section holds a .sw
 * overlay (see Wipe.tsx); its progress is a pure function of where the section
 * top sits in the viewport, so there is no timing, nothing to replay, and an
 * anchor jump or a reload mid-page lands in the right state. Also scrubs the
 * rows of [data-rise] lists. Only transform and opacity are written.
 */
export function useWipes(enabled: boolean) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.add('js-wipes');
    const items: WipeItem[] = [...document.querySelectorAll<HTMLElement>('[data-wipe]')].map((el) => {
      const sw = el.querySelector<HTMLElement>(':scope > .sw')!;
      return {
        el,
        mode: el.dataset.wipe ?? 'ltr',
        doc: el.dataset.wipeEnd === 'doc',
        covers: [...sw.querySelectorAll<HTMLElement>('.sw-c')],
        lines: [...sw.querySelectorAll<HTMLElement>('.sw-l')],
        w: 0,
        h: 0,
        secH: 0,
        last: -1,
      };
    });
    const swOf = (it: WipeItem) => it.el.querySelector<HTMLElement>(':scope > .sw')!;
    const rowLists = [...document.querySelectorAll<HTMLElement>('[data-rise]')].map((list) => ({
      list,
      rows: [...list.children] as HTMLElement[],
      last: '',
    }));

    const measure = () => {
      for (const it of items) {
        const sw = swOf(it);
        it.w = sw.offsetWidth;
        it.h = sw.offsetHeight;
        it.secH = it.el.offsetHeight;
        it.last = -1;
      }
    };

    const apply = () => {
      const vh = window.innerHeight;
      // reads first, writes after
      const tops = items.map((it) => it.el.getBoundingClientRect().top);
      const rowTops = rowLists.map((r) => ({ lt: r.list.getBoundingClientRect().top, lb: r.list.getBoundingClientRect().bottom, tops: [] as number[] }));
      rowLists.forEach((r, i) => {
        if (rowTops[i].lt < vh * 1.05 && rowTops[i].lb > -vh * 0.2) rowTops[i].tops = r.rows.map((row) => row.getBoundingClientRect().top);
      });

      items.forEach((it, i) => {
        const top = tops[i];
        const start = it.doc ? vh : vh * 0.97;
        const end = it.doc ? Math.max(vh - it.secH, vh * 0.3) + 1 : vh * 0.3;
        const p = clamp01((start - top) / (start - end));
        const key = it.mode === 'up' ? Math.round(p * 1000) + (vh - top) * 1e-3 : Math.round(p * 1000);
        if (key === it.last) return;
        it.last = key;
        const e = smooth(p);
        const done = e >= 0.999;
        const idle = e <= 0.001;
        const lineAlpha = idle || done ? 0 : clamp01(e / 0.08) * (1 - clamp01((e - 0.92) / 0.08));
        const { w, h } = it;
        const [c1, c2] = it.covers;
        const [l1, l2] = it.lines;
        const cov = (c: HTMLElement | undefined, t: string, hide: boolean) => {
          if (!c) return;
          c.style.transform = t;
          c.style.visibility = hide ? 'hidden' : 'visible';
        };
        const lin = (l: HTMLElement | undefined, x: number, y: number) => {
          if (!l) return;
          l.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          l.style.opacity = String(lineAlpha);
        };
        if (it.mode === 'ltr') {
          cov(c1, `scaleX(${Math.max(1 - e, 0.0001)})`, done);
          lin(l1, e * w, 0);
        } else if (it.mode === 'rtl') {
          cov(c1, `scaleX(${Math.max(1 - e, 0.0001)})`, done);
          lin(l1, (1 - e) * w, 0);
        } else if (it.mode === 'center') {
          const half = (w / 2) * (1 - e);
          cov(c1, `scaleX(${Math.max(1 - e, 0.0001)})`, done);
          cov(c2, `scaleX(${Math.max(1 - e, 0.0001)})`, done);
          lin(l1, half, 0);
          lin(l2, w - half, 0);
        } else {
          // up: the line rises from the bottom of the viewport to the section top
          const b = Math.max((vh - top) * (1 - p), 0);
          cov(c1, `scaleY(${Math.min(Math.max(b / Math.max(h, 1), 0.0001), 1)})`, done || idle);
          lin(l1, 0, Math.min(b, h));
        }
      });

      rowLists.forEach((r, i) => {
        const tops2 = rowTops[i].tops;
        if (!tops2.length) return;
        const q = tops2.map((t) => clamp01((vh * 0.98 - t) / (vh * 0.2)));
        const key = q.map((v) => Math.round(v * 100)).join(',');
        if (key === r.last) return;
        r.last = key;
        r.rows.forEach((row, k) => {
          const v = smooth(q[k]);
          row.style.opacity = String(v);
          row.style.transform = `translate3d(0, ${((1 - v) * 18).toFixed(1)}px, 0)`;
        });
      });
    };

    let raf = 0;
    const onScroll = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          apply();
        });
    };
    const onResize = () => {
      measure();
      onScroll();
    };
    measure();
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    const ro = new ResizeObserver(onResize);
    for (const it of items) ro.observe(swOf(it));
    void document.fonts?.ready.then(onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      root.classList.remove('js-wipes');
      for (const it of items) {
        for (const n of [...it.covers, ...it.lines]) n.removeAttribute('style');
      }
      for (const r of rowLists) for (const row of r.rows) row.removeAttribute('style');
    };
  }, [enabled]);
}

/**
 * Calls `apply(progress)` with 0..1 progress of a tall section scrolling past a
 * sticky stage. Runs once synchronously before first paint (no flash of a wrong
 * state), then at most once per animation frame while scrolling.
 */
export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  apply: (p: number) => void,
  enabled: boolean,
) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let raf = 0;
    let last = -1;
    const measure = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? clamp01(-r.top / span) : 0;
      if (Math.abs(p - last) < 0.0005) return;
      last = p;
      apply(p);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, apply, enabled]);
}

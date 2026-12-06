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

/**
 * One-shot reveal for [data-seam] / [data-rise] elements. Adds `is-on` when the
 * element's top enters the lower part of the viewport (animation then plays once
 * in CSS), or `is-on is-done` when it is already above the fold at load, so
 * nothing replays or stays hidden after a reload mid-page. Without the
 * `js-seams` class (reduced motion / no JS) the CSS leaves everything static.
 */
export function useSeams(enabled: boolean) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!enabled) return;
    root.classList.add('js-seams');
    const els = [...document.querySelectorAll<HTMLElement>('[data-seam], [data-rise]')];
    const pending = new Set<HTMLElement>();
    const settle = (el: HTMLElement, done: boolean) => {
      el.classList.add('is-on');
      if (done) el.classList.add('is-done');
      pending.delete(el);
      io.unobserve(el);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) settle(e.target as HTMLElement, false);
      },
      { rootMargin: '0px 0px -18% 0px' },
    );
    for (const el of els) {
      if (el.getBoundingClientRect().top < 0) settle(el, true);
      else {
        pending.add(el);
        io.observe(el);
      }
    }
    // A jump (anchor link, reload with restored scroll) can carry the viewport past an
    // element without it ever intersecting; mark those as already played so nothing
    // stays hidden when the reader scrolls back up.
    let raf = 0;
    const sweep = () => {
      raf = 0;
      for (const el of pending) if (el.getBoundingClientRect().bottom < 0) settle(el, true);
    };
    const onScroll = () => {
      if (!raf && pending.size) raf = requestAnimationFrame(sweep);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      root.classList.remove('js-seams');
      for (const el of els) el.classList.remove('is-on', 'is-done');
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

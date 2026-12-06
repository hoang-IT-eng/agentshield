import type { CSSProperties } from 'react';

export type WipeMode = 'ltr' | 'rtl' | 'center' | 'up';

/**
 * Scroll-scrubbed scan wipe, drawn over the top of the section it sits in.
 * The cover is painted in the colour of the section above, so the boundary
 * looks like the outgoing section carrying on; a red scan line drags the
 * incoming plate in behind it as the reader scrolls. Positions are written by
 * useWipes (transform only). Hidden by CSS unless html.js-wipes is set, so
 * reduced motion and the 404 page never see it.
 */
export function Wipe({ mode, bg, tone }: { mode: WipeMode; bg: string; tone?: 'amber' }) {
  const two = mode === 'center';
  return (
    <span
      className={`sw sw-${mode}${tone ? ` sw-${tone}` : ''}`}
      style={{ '--sw-bg': bg } as CSSProperties}
      aria-hidden="true"
    >
      <i className={`sw-c${two ? ' sw-c-a' : ''}`} />
      {two && <i className="sw-c sw-c-b" />}
      <i className={`sw-l ${mode === 'rtl' ? 't-r' : mode === 'up' ? 't-d' : mode === 'center' ? 't-r' : 't-l'}`} />
      {two && <i className="sw-l t-l" />}
    </span>
  );
}

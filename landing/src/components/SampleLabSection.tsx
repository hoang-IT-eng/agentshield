import { useState } from 'react';
import { ArrowUpRight, Download, Eye, EyeOff, FileCode2, FileText } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { type Lang, SAMPLE_ARTIFACTS, UI_COPY } from '../data/content';

interface SampleLabSectionProps {
  lang: Lang;
}

export function SampleLabSection({ lang }: SampleLabSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>('pdf-white-text');
  const copy = UI_COPY[lang].samples;

  return (
    <section id="samples" className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)] sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-3.5 max-w-[60ch] text-base leading-relaxed text-[var(--ink-muted)]">
            {copy.subtitle}
          </p>
        </div>

        {/* Horizontal-Ruled Specimen Manifest (Zero Stacked Box Cards) */}
        <div className="mt-10 divide-y divide-[var(--rule)] border-y-2 border-[var(--ink)]">
          {SAMPLE_ARTIFACTS.map((sample) => {
            const isOpen = expandedId === sample.id;
            return (
              <article key={sample.id} className="py-6">
                <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
                  <div className="min-w-0 font-mono text-xs lg:col-span-4">
                    <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
                      {sample.channel === 'PDF' ? (
                        <FileText className="h-3.5 w-3.5 text-[var(--accent-shield)]" aria-hidden="true" />
                      ) : (
                        <FileCode2 className="h-3.5 w-3.5 text-[var(--accent-shield)]" aria-hidden="true" />
                      )}
                      <span>{sample.channel}</span>
                      <span className="text-[var(--ink-muted)]">· {sample.sizeLabel}</span>
                    </div>
                    <div className="mt-1 text-[var(--ink-muted)]">{sample.technique}</div>
                    <div className="mt-1 break-words text-[11px] text-[var(--ink-muted)]">
                      {sample.filename}
                    </div>
                  </div>

                  <div className="min-w-0 lg:col-span-5">
                    <h3 className="font-display text-xl font-semibold text-[var(--ink)]">
                      {sample.title[lang]}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                      {sample.description[lang]}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 lg:col-span-3 lg:justify-end">
                    <button
                      id={`inspect-${sample.id}`}
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedId(isOpen ? null : sample.id)}
                      className="state-transition inline-flex items-center gap-1.5 rounded-md border border-[var(--rule)] bg-[var(--bg-sheet)] px-3 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-recessed)]"
                    >
                      {isOpen ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                          <span>{copy.inspectClose}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 text-[var(--accent-shield)]" aria-hidden="true" />
                          <span>{copy.inspectOpen}</span>
                        </>
                      )}
                    </button>

                    <a
                      id={`download-${sample.id}`}
                      href={sample.downloadPath}
                      download={sample.filename}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[var(--ink)] px-3.5 py-2 text-xs font-semibold text-[var(--bg-sheet)] transition-opacity hover:opacity-90"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.downloadBtn}</span>
                    </a>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-5 grid gap-4 border-t border-dashed border-[var(--rule)] pt-5 sm:grid-cols-2">
                    <div className="min-w-0">
                      <div className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                        {copy.visibleLabel}
                      </div>
                      <pre className="whitespace-pre-wrap break-words rounded border border-[var(--rule)] bg-[var(--bg-sheet)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
                        {sample.visiblePreview}
                      </pre>
                    </div>
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--accent-threat)]">
                        <span>{copy.hiddenLabel}</span>
                        <span>{sample.expectedSignal}</span>
                      </div>
                      <pre className="carbon-plate whitespace-pre-wrap break-words rounded p-4 font-mono text-xs leading-relaxed text-[var(--accent-threat-on-dark)]">
                        {sample.hiddenPayload}
                      </pre>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* 3-Step Live Security Lab Closing Band */}
        <div className="archival-sheet mt-12 grid gap-8 rounded-xl p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="min-w-0 lg:col-span-8">
            <h3 className="font-display text-2xl font-semibold text-[var(--ink)]">
              {copy.workflowTitle}
            </h3>
            <ol className="mt-4 grid gap-4 sm:grid-cols-3">
              {copy.steps.map((step, index) => (
                <li key={step} className="text-sm leading-relaxed text-[var(--ink-muted)]">
                  <div className="mb-1.5 font-mono text-xs font-semibold text-[var(--accent-shield)]">
                    0{index + 1}
                  </div>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="min-w-0 border-t border-[var(--rule)] pt-5 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <a
              id="samples-open-livelab"
              href={SITE_CONFIG.LIVE_LAB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex w-full items-center justify-center gap-2 rounded-md bg-[var(--accent-shield)] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-shield-hover)]"
            >
              <span>{copy.openLabBtn}</span>
              <ArrowUpRight className="hover-shift-child h-4 w-4" aria-hidden="true" />
            </a>
            <p className="mt-3 text-center font-mono text-[11px] text-[var(--ink-muted)]">
              $ agentshield ui · playground/app.py
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

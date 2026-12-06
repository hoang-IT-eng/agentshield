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
    <section id="samples" className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-[#0F766E]">
            {copy.eyebrow}
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-[#111315] sm:text-3xl">
            {copy.title}
          </h2>
          <p className="mt-3 text-base text-[#4B5563]">{copy.subtitle}</p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Sample Attack Downloads + Hidden Payload Inspector */}
          <div className="min-w-0 space-y-4 lg:col-span-8">
            {SAMPLE_ARTIFACTS.map((sample) => {
              const isOpen = expandedId === sample.id;
              return (
                <article
                  key={sample.id}
                  className="surface-card overflow-hidden rounded-lg p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1 rounded border border-[#E4E4DE] bg-[#F6F6F3] px-2 py-0.5 font-semibold text-[#111315]">
                          {sample.channel === 'PDF' ? (
                            <FileText className="h-3 w-3 text-[#0F766E]" aria-hidden="true" />
                          ) : (
                            <FileCode2 className="h-3 w-3 text-[#0F766E]" aria-hidden="true" />
                          )}
                          {sample.channel}
                        </span>
                        <span className="text-[#4B5563]">{sample.technique}</span>
                        <span className="text-[#6B7280]">· {sample.sizeLabel}</span>
                      </div>

                      <h3 className="mt-2 font-display text-lg font-semibold text-[#111315]">
                        {sample.title[lang]}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                        {sample.description[lang]}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                      <a
                        id={`download-${sample.id}`}
                        href={sample.downloadPath}
                        download={sample.filename}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#111315] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#262B31]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copy.downloadBtn}</span>
                      </a>

                      <button
                        id={`inspect-${sample.id}`}
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedId(isOpen ? null : sample.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4DE] bg-white px-3 py-1.5 text-xs font-medium text-[#111315] transition-colors hover:bg-[#EFEFEA]"
                      >
                        {isOpen ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5 text-[#4B5563]" aria-hidden="true" />
                            <span>{copy.inspectClose}</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                            <span>{copy.inspectOpen}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-4 grid gap-3 border-t border-[#E4E4DE] pt-4 sm:grid-cols-2">
                      <div className="min-w-0">
                        <div className="mb-1 font-mono text-[11px] uppercase tracking-wider text-[#4B5563]">
                          {copy.visibleLabel}
                        </div>
                        <pre className="whitespace-pre-wrap break-words rounded border border-[#E4E4DE] bg-[#F6F6F3] p-3 font-mono text-xs text-[#111315]">
                          {sample.visiblePreview}
                        </pre>
                      </div>
                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-1 font-mono text-[11px] uppercase tracking-wider text-[#B91C1C]">
                          <span>{copy.hiddenLabel}</span>
                          <span>{sample.expectedSignal}</span>
                        </div>
                        <pre className="terminal-panel whitespace-pre-wrap break-words rounded p-3 font-mono text-xs text-[#FCA5A5]">
                          {sample.hiddenPayload}
                        </pre>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* 3-Step Live Lab Launch Panel */}
          <aside className="lg:col-span-4">
            <div className="surface-card sticky top-24 rounded-lg p-6">
              <h3 className="font-display text-lg font-semibold text-[#111315]">
                {copy.workflowTitle}
              </h3>

              <ol className="mt-4 space-y-4">
                {copy.steps.map((step, index) => (
                  <li key={step} className="flex gap-3 text-sm leading-relaxed text-[#4B5563]">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#E4E4DE] bg-[#F6F6F3] font-mono text-xs font-semibold text-[#111315]">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              <a
                id="samples-open-livelab"
                href={SITE_CONFIG.LIVE_LAB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#0F766E] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#115E59]"
              >
                <span>{copy.openLabBtn}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <p className="mt-3 text-center font-mono text-[11px] text-[#6B7280]">
                $ agentshield ui · playground/app.py
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

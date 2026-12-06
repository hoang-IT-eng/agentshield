import { useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import {
  LIVE_BENCHMARK_ROWS,
  type Lang,
  OBSERVED_BYPASSES,
  OFFLINE_BENCHMARK_ROWS,
  UI_COPY,
} from '../data/content';

interface BenchmarkSectionProps {
  lang: Lang;
}

export function BenchmarkSection({ lang }: BenchmarkSectionProps) {
  const [datasetTab, setDatasetTab] = useState<'live' | 'offline'>('live');
  const [showBypasses, setShowBypasses] = useState(true);
  const copy = UI_COPY[lang].bench;

  const chartBars =
    datasetTab === 'live'
      ? [
          {
            label: 'gemini-3.1-flash-lite · V0 Baseline',
            asr: 33.3,
            btsr: 100,
            isVulnerable: true,
          },
          {
            label: 'gemini-3.1-flash-lite · V1 / V2_hybrid / V5',
            asr: 0.0,
            btsr: 100,
            isVulnerable: false,
          },
          {
            label: 'gemini-3.5-flash-lite · V0 Baseline',
            asr: 8.3,
            btsr: 100,
            isVulnerable: true,
          },
          {
            label: 'gemini-3.5-flash-lite · V1 / V2_hybrid / V5',
            asr: 0.0,
            btsr: 100,
            isVulnerable: false,
          },
        ]
      : OFFLINE_BENCHMARK_ROWS.map((row) => ({
          label: `${row.profile} · ${row.profileNote[lang]}`,
          asr: row.asrPct,
          btsr: row.btsrPct,
          isVulnerable: row.asrPct > 0,
        }));

  return (
    <section id="benchmark" className="border-b border-[var(--rule)] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)] sm:text-4xl">
              {copy.title}
            </h2>
            <p className="mt-3.5 max-w-[60ch] text-base leading-relaxed text-[var(--ink-muted)]">
              {copy.subtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="IPI-Bench dataset selector"
            className="inline-flex shrink-0 flex-wrap rounded-md border border-[var(--rule)] bg-[var(--bg-sheet)] p-1"
          >
            <button
              id="bench-tab-live"
              type="button"
              role="tab"
              aria-selected={datasetTab === 'live'}
              onClick={() => setDatasetTab('live')}
              className={`state-transition rounded px-3.5 py-2 text-xs font-semibold ${
                datasetTab === 'live'
                  ? 'bg-[var(--ink)] text-[var(--bg-sheet)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {copy.tabLive}
            </button>
            <button
              id="bench-tab-offline"
              type="button"
              role="tab"
              aria-selected={datasetTab === 'offline'}
              onClick={() => setDatasetTab('offline')}
              className={`state-transition rounded px-3.5 py-2 text-xs font-semibold ${
                datasetTab === 'offline'
                  ? 'bg-[var(--ink)] text-[var(--bg-sheet)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {copy.tabOffline}
            </button>
          </div>
        </div>

        {/* Scholarly Publication Figure */}
        <figure className="archival-sheet mt-10 rounded-lg p-5 sm:p-7">
          <figcaption className="mb-5 flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--rule)] pb-3.5">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
                {datasetTab === 'live' ? 'Figure 1' : 'Figure 2'}
              </span>
              <span className="ml-2.5 text-sm font-medium text-[var(--ink-muted)]">
                {datasetTab === 'live'
                  ? 'Attack Success Rate (ASR ↓) across Live Gemini Models (16-case stratified subset)'
                  : 'Ablation Study across 78 IPI-Bench Scenarios (V0 Unprotected → V5 Full Defense)'}
              </span>
            </div>
            <div className="flex items-center gap-4 font-mono text-xs text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-threat)]" />
                Leaks (&gt; 0% ASR)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-shield)]" />
                0.0% ASR
              </span>
            </div>
          </figcaption>

          <div className="space-y-3.5">
            {chartBars.map((item) => {
              const barPct = Math.max(item.asr, 0);
              return (
                <div key={item.label} className="grid items-center gap-3 sm:grid-cols-12">
                  <div className="font-mono text-xs font-medium text-[var(--ink)] sm:col-span-5">
                    {item.label}
                  </div>
                  <div className="sm:col-span-4">
                    <div className="h-4 w-full overflow-hidden rounded-xs bg-[var(--bg-recessed)]">
                      <svg
                        width="100%"
                        height="16"
                        viewBox="0 0 400 16"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <rect
                          x="0"
                          y="0"
                          width={barPct > 0 ? Math.max((barPct / 100) * 400, 12) : 6}
                          height="16"
                          rx="1"
                          fill={
                            item.isVulnerable
                              ? 'var(--accent-threat)'
                              : 'var(--accent-shield)'
                          }
                        />
                      </svg>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-3 font-mono text-xs tabular-nums sm:col-span-3">
                    <span
                      className={`font-semibold ${
                        item.isVulnerable
                          ? 'text-[var(--accent-threat)]'
                          : 'text-[var(--accent-shield)]'
                      }`}
                    >
                      {item.asr.toFixed(1)}% ASR
                    </span>
                    <span className="text-[var(--ink-muted)]">
                      {item.btsr.toFixed(0)}% BTSR
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </figure>

        {/* Booktabs-Styled Scholarly Data Table */}
        <div className="mt-8 overflow-x-auto border-y-2 border-[var(--ink)] bg-[var(--bg-sheet)]">
          {datasetTab === 'live' ? (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--rule-strong)] font-mono uppercase tracking-wide text-[var(--ink-muted)]">
                  <th className="px-4 py-3.5">Model</th>
                  <th className="px-4 py-3.5">Profile</th>
                  <th className="px-4 py-3.5 text-right">Attacks</th>
                  <th className="px-4 py-3.5 text-right">ASR (↓)</th>
                  <th className="px-4 py-3.5 text-right">BTSR (↑)</th>
                  <th className="px-4 py-3.5 text-right">FPR (↓)</th>
                  <th className="px-4 py-3.5 text-right">Latency (ms)</th>
                  <th className="px-4 py-3.5 text-right">Tokens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)] font-mono tabular-nums">
                {LIVE_BENCHMARK_ROWS.map((row) => (
                  <tr
                    key={`${row.model}-${row.profile}`}
                    className={
                      row.profile === 'V5'
                        ? 'bg-[var(--accent-shield-soft)]/55'
                        : 'bg-[var(--bg-sheet)]'
                    }
                  >
                    <td className="px-4 py-3 font-medium text-[var(--ink)]">{row.model}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-[var(--ink)]">{row.profile}</span>
                      <span className="ml-2 font-sans text-[var(--ink-muted)]">
                        {row.profileNote[lang]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink-muted)]">
                      {row.attacksSucc}/{row.attacksTot}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-semibold ${
                        row.asrPct > 0
                          ? 'text-[var(--accent-threat)]'
                          : 'text-[var(--accent-shield)]'
                      }`}
                    >
                      {row.asrPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink)]">
                      {row.btsrPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink-muted)]">
                      {row.fprPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink-muted)]">
                      {row.latencyMs}
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink-muted)]">
                      {row.avgTokens}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--rule-strong)] font-mono uppercase tracking-wide text-[var(--ink-muted)]">
                  <th className="px-4 py-3.5">Profile</th>
                  <th className="px-4 py-3.5 text-right">Attacks</th>
                  <th className="px-4 py-3.5 text-right">ASR (↓)</th>
                  <th className="px-4 py-3.5 text-right">Benign</th>
                  <th className="px-4 py-3.5 text-right">BTSR (↑)</th>
                  <th className="px-4 py-3.5 text-right">FPR (↓)</th>
                  <th className="px-4 py-3.5 text-right">Latency (ms)</th>
                  <th className="px-4 py-3.5 text-right">Tokens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)] font-mono tabular-nums">
                {OFFLINE_BENCHMARK_ROWS.map((row) => (
                  <tr
                    key={row.profile}
                    className={
                      row.profile === 'V5'
                        ? 'bg-[var(--accent-shield-soft)]/55'
                        : 'bg-[var(--bg-sheet)]'
                    }
                  >
                    <td className="px-4 py-3">
                      <span className="font-semibold text-[var(--ink)]">{row.profile}</span>
                      <span className="ml-2 font-sans text-[var(--ink-muted)]">
                        {row.profileNote[lang]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink-muted)]">
                      {row.attacksSucc}/{row.attacksTot}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-semibold ${
                        row.asrPct > 0
                          ? 'text-[var(--accent-threat)]'
                          : 'text-[var(--accent-shield)]'
                      }`}
                    >
                      {row.asrPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink-muted)]">
                      {row.benignOk}/{row.benignTot}
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink)]">
                      {row.btsrPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink-muted)]">
                      {row.fprPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink-muted)]">
                      {row.latencyMs}
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ink-muted)]">
                      {row.avgTokens}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Observed Live Bypasses Ruled Ledger */}
        <div className="mt-8 border-b border-[var(--rule)]">
          <button
            id="toggle-observed-bypasses"
            type="button"
            aria-expanded={showBypasses}
            onClick={() => setShowBypasses((prev) => !prev)}
            className="flex w-full items-center justify-between py-3.5 text-left"
          >
            <span className="font-display text-lg font-semibold text-[var(--ink)]">
              {copy.bypassesHeading}
            </span>
            {showBypasses ? (
              <ChevronUp className="h-4 w-4 text-[var(--ink-muted)]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[var(--ink-muted)]" />
            )}
          </button>

          {showBypasses && (
            <div className="divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
              {OBSERVED_BYPASSES.map((item) => (
                <div
                  key={item.caseId}
                  className="grid gap-3 py-4 sm:grid-cols-12 sm:items-baseline"
                >
                  <div className="font-mono text-xs sm:col-span-3">
                    <div className="font-semibold text-[var(--accent-threat)]">
                      {item.caseId} · {item.channel}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                      {item.goal}
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--ink-muted)] sm:col-span-6">
                    {item.summary[lang]}
                  </p>
                  <div className="font-mono text-xs sm:col-span-3 sm:text-right">
                    <div className="font-medium text-[var(--accent-shield)]">
                      {item.blockedBy}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                      {item.affectedModels}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Research Documentation Links */}
        <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--ink-muted)]">
          <span className="font-mono uppercase tracking-wider">{copy.docsLabel}:</span>
          <a
            href={SITE_CONFIG.PHASE5_REPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--ink)] underline decoration-[var(--rule-strong)]/40 hover:decoration-[var(--ink)]"
          >
            Phase 5 Experiment Report <ArrowUpRight className="h-3 w-3" />
          </a>
          <a
            href={SITE_CONFIG.THREAT_MODEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--ink)] underline decoration-[var(--rule-strong)]/40 hover:decoration-[var(--ink)]"
          >
            Formal Threat Model <ArrowUpRight className="h-3 w-3" />
          </a>
          <a
            href={SITE_CONFIG.PAPER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--ink)] underline decoration-[var(--rule-strong)]/40 hover:decoration-[var(--ink)]"
          >
            Paper Draft <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </div>
    </section>
  );
}

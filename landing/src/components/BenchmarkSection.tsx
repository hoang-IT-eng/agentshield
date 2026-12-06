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
            label: 'gemini-3.1-flash-lite · V0',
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
            label: 'gemini-3.5-flash-lite · V0',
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
          label: `${row.profile} (${row.profileNote[lang]})`,
          asr: row.asrPct,
          btsr: row.btsrPct,
          isVulnerable: row.asrPct > 0,
        }));

  return (
    <section id="benchmark" className="border-b border-[#E4E4DE] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-[#0F766E]">
              {copy.eyebrow}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#111315] sm:text-3xl">
              {copy.title}
            </h2>
            <p className="mt-3 text-base text-[#4B5563]">{copy.subtitle}</p>
          </div>

          <div
            role="tablist"
            aria-label="IPI-Bench dataset selector"
            className="inline-flex shrink-0 rounded-md border border-[#E4E4DE] bg-white p-1"
          >
            <button
              id="bench-tab-live"
              type="button"
              role="tab"
              aria-selected={datasetTab === 'live'}
              onClick={() => setDatasetTab('live')}
              className={`rounded px-3.5 py-2 text-xs font-semibold transition-colors ${
                datasetTab === 'live'
                  ? 'bg-[#111315] text-white'
                  : 'text-[#4B5563] hover:text-[#111315]'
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
              className={`rounded px-3.5 py-2 text-xs font-semibold transition-colors ${
                datasetTab === 'offline'
                  ? 'bg-[#111315] text-white'
                  : 'text-[#4B5563] hover:text-[#111315]'
              }`}
            >
              {copy.tabOffline}
            </button>
          </div>
        </div>

        {/* SVG Chart Visualization: ASR ↓ vs Benign Utility ↑ */}
        <div className="surface-card mt-8 rounded-lg p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="font-display text-sm font-semibold text-[#111315]">
              {datasetTab === 'live'
                ? 'Attack Success Rate (ASR ↓) Across Live Gemini Models (16-Case Stratified Suite)'
                : 'Ablation Study: Attack Success Rate (ASR ↓) Across 78 Scenarios (V0–V5)'}
            </div>
            <div className="flex items-center gap-4 font-mono text-xs text-[#4B5563]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#B91C1C]" />
                ASR &gt; 0%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0F766E]" />
                0.0% ASR (Protected)
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {chartBars.map((item) => {
              const barPct = Math.max(item.asr, 0);
              return (
                <div key={item.label} className="grid items-center gap-3 sm:grid-cols-12">
                  <div className="font-mono text-xs text-[#111315] sm:col-span-5">
                    {item.label}
                  </div>
                  <div className="sm:col-span-5">
                    <div className="h-5 w-full overflow-hidden rounded bg-[#EFEFEA]">
                      <svg
                        width="100%"
                        height="20"
                        viewBox="0 0 400 20"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <rect
                          x="0"
                          y="0"
                          width={barPct > 0 ? Math.max((barPct / 100) * 400, 10) : 6}
                          height="20"
                          rx="2"
                          fill={item.isVulnerable ? '#B91C1C' : '#0F766E'}
                        />
                      </svg>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-3 font-mono text-xs tabular-nums sm:col-span-2">
                    <span
                      className={`font-semibold ${
                        item.isVulnerable ? 'text-[#B91C1C]' : 'text-[#0F766E]'
                      }`}
                    >
                      {item.asr.toFixed(1)}% ASR
                    </span>
                    <span className="text-[#6B7280]">{item.btsr.toFixed(0)}% BTSR</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quantitative Table */}
        <div className="surface-card mt-5 overflow-hidden rounded-lg">
          <div className="overflow-x-auto">
            {datasetTab === 'live' ? (
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E4E4DE] bg-[#F6F6F3] font-mono uppercase text-[#4B5563]">
                    <th className="px-4 py-3">Model</th>
                    <th className="px-4 py-3">Profile</th>
                    <th className="px-4 py-3 text-right">Attacks (Succ/Tot)</th>
                    <th className="px-4 py-3 text-right">ASR (↓)</th>
                    <th className="px-4 py-3 text-right">BTSR / Utility (↑)</th>
                    <th className="px-4 py-3 text-right">FPR (↓)</th>
                    <th className="px-4 py-3 text-right">Avg Latency (ms)</th>
                    <th className="px-4 py-3 text-right">Avg Tokens</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4DE] font-mono tabular-nums">
                  {LIVE_BENCHMARK_ROWS.map((row) => (
                    <tr
                      key={`${row.model}-${row.profile}`}
                      className={row.profile === 'V5' ? 'bg-[#F0FDFA]/50' : 'bg-white'}
                    >
                      <td className="px-4 py-3 font-medium text-[#111315]">{row.model}</td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[#111315]">{row.profile}</span>
                        <span className="ml-2 font-sans text-[#6B7280]">
                          {row.profileNote[lang]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-[#4B5563]">
                        {row.attacksSucc}/{row.attacksTot}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          row.asrPct > 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'
                        }`}
                      >
                        {row.asrPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right text-[#111315]">
                        {row.btsrPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right text-[#4B5563]">
                        {row.fprPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right text-[#4B5563]">{row.latencyMs}</td>
                      <td className="px-4 py-3 text-right text-[#4B5563]">{row.avgTokens}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E4E4DE] bg-[#F6F6F3] font-mono uppercase text-[#4B5563]">
                    <th className="px-4 py-3">Profile</th>
                    <th className="px-4 py-3 text-right">Attacks (Succ/Tot)</th>
                    <th className="px-4 py-3 text-right">ASR (↓)</th>
                    <th className="px-4 py-3 text-right">Benign (OK/Tot)</th>
                    <th className="px-4 py-3 text-right">BTSR (↑)</th>
                    <th className="px-4 py-3 text-right">FPR (↓)</th>
                    <th className="px-4 py-3 text-right">Latency (ms)</th>
                    <th className="px-4 py-3 text-right">Avg Tokens</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4DE] font-mono tabular-nums">
                  {OFFLINE_BENCHMARK_ROWS.map((row) => (
                    <tr
                      key={row.profile}
                      className={row.profile === 'V5' ? 'bg-[#F0FDFA]/50' : 'bg-white'}
                    >
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[#111315]">{row.profile}</span>
                        <span className="ml-2 font-sans text-[#6B7280]">
                          {row.profileNote[lang]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-[#4B5563]">
                        {row.attacksSucc}/{row.attacksTot}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          row.asrPct > 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'
                        }`}
                      >
                        {row.asrPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right text-[#4B5563]">
                        {row.benignOk}/{row.benignTot}
                      </td>
                      <td className="px-4 py-3 text-right text-[#111315]">
                        {row.btsrPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right text-[#4B5563]">
                        {row.fprPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right text-[#4B5563]">{row.latencyMs}</td>
                      <td className="px-4 py-3 text-right text-[#4B5563]">{row.avgTokens}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Observed Live Bypasses Accordion */}
        <div className="surface-card mt-5 rounded-lg">
          <button
            id="toggle-observed-bypasses"
            type="button"
            aria-expanded={showBypasses}
            onClick={() => setShowBypasses((prev) => !prev)}
            className="flex w-full items-center justify-between px-5 py-4 text-left"
          >
            <span className="font-display text-sm font-semibold text-[#111315]">
              {copy.bypassesHeading}
            </span>
            {showBypasses ? (
              <ChevronUp className="h-4 w-4 text-[#4B5563]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#4B5563]" />
            )}
          </button>

          {showBypasses && (
            <div className="grid gap-4 border-t border-[#E4E4DE] p-5 sm:grid-cols-2">
              {OBSERVED_BYPASSES.map((item) => (
                <div
                  key={item.caseId}
                  className="rounded-md border border-[#E4E4DE] bg-[#F6F6F3]/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#B91C1C]">
                      {item.caseId} · {item.channel}
                    </span>
                    <span className="font-mono text-[11px] text-[#4B5563]">
                      {item.goal}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4B5563]">
                    {item.summary[lang]}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4DE] pt-2 font-mono text-[11px]">
                    <span className="text-[#6B7280]">V0 hit: {item.affectedModels}</span>
                    <span className="font-medium text-[#0F766E]">{item.blockedBy}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Research Documentation Links */}
        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-medium text-[#4B5563]">
          <span className="font-mono uppercase tracking-wider text-[#6B7280]">
            {copy.docsLabel}:
          </span>
          <a
            href={SITE_CONFIG.PHASE5_REPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded border border-[#E4E4DE] bg-white px-3 py-1.5 text-[#111315] hover:bg-[#EFEFEA]"
          >
            Phase 5 Experiment Report <ArrowUpRight className="h-3 w-3" />
          </a>
          <a
            href={SITE_CONFIG.THREAT_MODEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded border border-[#E4E4DE] bg-white px-3 py-1.5 text-[#111315] hover:bg-[#EFEFEA]"
          >
            Formal Threat Model <ArrowUpRight className="h-3 w-3" />
          </a>
          <a
            href={SITE_CONFIG.PAPER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded border border-[#E4E4DE] bg-white px-3 py-1.5 text-[#111315] hover:bg-[#EFEFEA]"
          >
            Paper Draft <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </div>
    </section>
  );
}

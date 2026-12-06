import { useState } from 'react';
import { FileText, Globe, Mail } from 'lucide-react';
import {
  type ChannelId,
  DEFENSE_LAYERS,
  type Lang,
  type LayerId,
  UI_COPY,
} from '../data/content';

interface ArchitectureSectionProps {
  lang: Lang;
}

export function ArchitectureSection({ lang }: ArchitectureSectionProps) {
  const [activeLayerId, setActiveLayerId] = useState<LayerId>('L1');
  const [activeChannel, setActiveChannel] = useState<ChannelId>('pdf');
  const copy = UI_COPY[lang].arch;

  const activeLayer =
    DEFENSE_LAYERS.find((layer) => layer.id === activeLayerId) ?? DEFENSE_LAYERS[0];
  const channelData = activeLayer.channels[activeChannel];

  const channels: { id: ChannelId; label: string; Icon: typeof FileText }[] = [
    { id: 'pdf', label: 'PDF Invoice', Icon: FileText },
    { id: 'email', label: 'External Email', Icon: Mail },
    { id: 'web', label: 'Fetched Webpage', Icon: Globe },
  ];

  const guaranteeBadgeClass =
    activeLayer.guarantee === 'deterministic'
      ? 'border-[var(--accent-shield)]/35 bg-[var(--accent-shield-soft)] text-[var(--accent-shield-hover)]'
      : activeLayer.guarantee === 'isolation'
        ? 'border-[var(--accent-taint)]/35 bg-[var(--accent-taint-soft)] text-[var(--accent-taint)]'
        : 'border-[var(--rule)] bg-[var(--bg-recessed)] text-[var(--ink)]';

  return (
    <section id="architecture" className="border-b border-[var(--rule)] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)] sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-3.5 max-w-[60ch] text-base leading-relaxed text-[var(--ink-muted)]">
            {copy.subtitle}
          </p>
        </div>

        {/* Asymmetric 4/8 Architectural Specification Ledger (Zero Identical Card Grid) */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Ruled Layer Index */}
          <div
            role="tablist"
            aria-label="Defense layers L1 to L5"
            className="min-w-0 divide-y divide-[var(--rule)] border-y border-[var(--rule-strong)] lg:col-span-4"
          >
            {DEFENSE_LAYERS.map((layer) => {
              const selected = layer.id === activeLayerId;
              return (
                <button
                  key={layer.id}
                  id={`layer-tab-${layer.id.toLowerCase()}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveLayerId(layer.id)}
                  className={`state-transition flex w-full items-start gap-3.5 px-3 py-4 text-left ${
                    selected
                      ? 'bg-[var(--bg-sheet)]'
                      : 'bg-transparent hover:bg-[var(--bg-recessed)]/60'
                  }`}
                >
                  <span
                    className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                      selected ? 'text-[var(--accent-shield)]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {layer.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`font-display text-base font-semibold leading-snug ${
                        selected ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {layer.title[lang]}
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                      {layer.subtitle[lang]}
                    </div>
                  </div>
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[var(--accent-shield)]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Column: Specification Sheet & Flush Trace Split */}
          <div className="archival-sheet min-w-0 overflow-hidden rounded-lg lg:col-span-8">
            <div className="border-b border-[var(--rule)] p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                      {activeLayer.id}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] font-medium ${guaranteeBadgeClass}`}
                    >
                      {activeLayer.guaranteeLabel[lang]}
                    </span>
                  </div>
                  <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-[var(--ink-muted)]">
                    {activeLayer.description[lang]}
                  </p>
                  <div className="mt-3 font-mono text-xs text-[var(--ink-muted)]">
                    {copy.symbolLabel}:{' '}
                    <code className="font-medium text-[var(--ink)]">{activeLayer.symbol}</code>
                  </div>
                </div>

                {/* Channel Switcher */}
                <div className="shrink-0">
                  <div className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                    {copy.channelLabel}
                  </div>
                  <div
                    role="tablist"
                    aria-label="Attack channel switcher"
                    className="flex flex-wrap rounded-md border border-[var(--rule)] bg-[var(--bg-canvas)] p-0.5"
                  >
                    {channels.map(({ id, label, Icon }) => {
                      const selected = id === activeChannel;
                      return (
                        <button
                          key={id}
                          id={`channel-btn-${id}`}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveChannel(id)}
                          className={`state-transition inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium ${
                            selected
                              ? 'bg-[var(--ink)] text-[var(--bg-sheet)]'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Flush Split Pane (Zero Nested Boxes) */}
            <div className="grid divide-y divide-[var(--rule)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              <div className="min-w-0 bg-[var(--accent-threat-soft)]/55 p-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-medium text-[var(--accent-threat)]">
                  <span>{copy.beforeLabel}</span>
                  <span>{activeChannel.toUpperCase()}</span>
                </div>
                <pre className="min-h-[10.5rem] overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--ink)]">
                  {channelData.attackInput}
                </pre>
              </div>

              <div className="min-w-0 bg-[var(--bg-plate)] p-5 text-[var(--ink-on-dark)]">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-medium text-[var(--accent-shield-on-dark)]">
                  <span>{copy.afterLabel}</span>
                  <span>{channelData.outcomeLabel[lang]}</span>
                </div>
                <pre className="min-h-[10.5rem] overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--ink-on-dark)]">
                  {channelData.defenseTrace}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

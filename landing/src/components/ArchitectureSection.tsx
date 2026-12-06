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
      ? 'border-[#0F766E]/30 bg-[#F0FDFA] text-[#0F766E]'
      : activeLayer.guarantee === 'isolation'
        ? 'border-[#B45309]/30 bg-[#FFFBEB] text-[#B45309]'
        : 'border-[#4B5563]/30 bg-[#F3F4F6] text-[#374151]';

  return (
    <section id="architecture" className="border-b border-[#E4E4DE] py-16 sm:py-20">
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

        {/* 5-Layer Selector Pipeline */}
        <div
          role="tablist"
          aria-label="Defense layers L1 to L5"
          className="mt-8 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5"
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
                className={`flex flex-col items-start rounded-lg border px-4 py-3.5 text-left transition-colors ${
                  selected
                    ? 'border-[#111315] bg-[#111315] text-white'
                    : 'border-[#E4E4DE] bg-white text-[#111315] hover:bg-[#EFEFEA]'
                }`}
              >
                <span
                  className={`font-mono text-xs font-semibold ${
                    selected ? 'text-[#2DD4BF]' : 'text-[#0F766E]'
                  }`}
                >
                  {layer.code}
                </span>
                <span className="mt-1 font-display text-sm font-semibold leading-snug">
                  {layer.title[lang]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Interactive Layer Inspector Panel */}
        <div className="surface-card mt-5 rounded-lg p-5 sm:p-6">
          <div className="flex flex-col gap-4 border-b border-[#E4E4DE] pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#111315]">
                  {activeLayer.id}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[11px] font-medium ${guaranteeBadgeClass}`}
                >
                  {activeLayer.guaranteeLabel[lang]}
                </span>
                <span className="font-mono text-xs text-[#6B7280]">
                  {copy.symbolLabel}: <code className="text-[#111315]">{activeLayer.symbol}</code>
                </span>
              </div>
              <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#4B5563]">
                {activeLayer.description[lang]}
              </p>
            </div>

            {/* Channel Switcher */}
            <div className="shrink-0">
              <div className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-[#6B7280]">
                {copy.channelLabel}
              </div>
              <div
                role="tablist"
                aria-label="Attack channel switcher"
                className="flex flex-wrap rounded-md border border-[#E4E4DE] bg-[#F6F6F3] p-0.5"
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
                      className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                        selected
                          ? 'bg-white text-[#111315] shadow-xs'
                          : 'text-[#4B5563] hover:text-[#111315]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Before -> After Execution Trace */}
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#B91C1C]">
                <span>{copy.beforeLabel}</span>
                <span>{activeChannel.toUpperCase()}</span>
              </div>
              <pre className="h-44 overflow-x-auto overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-[#E4E4DE] bg-[#FEF2F2]/60 p-4 font-mono text-xs leading-relaxed text-[#111315]">
                {channelData.attackInput}
              </pre>
            </div>

            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#0F766E]">
                <span>{copy.afterLabel}</span>
                <span>{channelData.outcomeLabel[lang]}</span>
              </div>
              <pre className="terminal-panel h-44 overflow-x-auto overflow-y-auto whitespace-pre-wrap break-words rounded-md p-4 font-mono text-xs leading-relaxed text-[#E5E7EB]">
                {channelData.defenseTrace}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

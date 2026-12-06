import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import {
  CLI_SNIPPET,
  type Lang,
  MCP_CLIENT_CONFIGS,
  type McpClientId,
  POLICY_YAML_SNIPPET,
  SDK_SNIPPET,
  UI_COPY,
} from '../data/content';

interface QuickstartSectionProps {
  lang: Lang;
}

type IntegrationTab = 'mcp' | 'sdk' | 'cli' | 'policy';

export function QuickstartSection({ lang }: QuickstartSectionProps) {
  const [activeTab, setActiveTab] = useState<IntegrationTab>('mcp');
  const [mcpClient, setMcpClient] = useState<McpClientId>('antigravity');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copy = UI_COPY[lang].quickstart;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1800);
  };

  const mcpTools = [
    {
      name: 'scan_document',
      desc:
        lang === 'en'
          ? 'Runs L1 Sanitizer + Spotlighting & L2 Classifier on raw + sanitized text, HTML, emails, or PDFs (with Base64/ROT13 decoding).'
          : 'Quét L1 Sanitizer + Spotlighting & L2 Classifier trên cả bản thô và sạch cho văn bản, HTML, email, PDF (giải mã Base64/ROT13).',
    },
    {
      name: 'check_dlp',
      desc:
        lang === 'en'
          ? 'Validates outbound answers with L5 OutputDLPValidator against Markdown pixel exfiltration, API keys (sk-, AKIA*), and CANARY_* tokens.'
          : 'Kiểm tra đầu ra bằng L5 OutputDLPValidator chống ảnh Markdown rò rỉ dữ liệu, API key và CANARY_*.',
    },
    {
      name: 'audit_policy',
      desc:
        lang === 'en'
          ? 'Benchmarks any policy.yaml against IPI-Bench, returning ASR, BTSR, FPR, Security Grade (A+–F), and hardening tips.'
          : 'Đánh giá nhanh policy.yaml qua IPI-Bench, trả về ASR, BTSR, FPR, xếp hạng (A+–F) và khuyến nghị gia cố.',
    },
  ];

  const activeSnippet =
    activeTab === 'mcp'
      ? MCP_CLIENT_CONFIGS[mcpClient].snippet
      : activeTab === 'sdk'
        ? SDK_SNIPPET
        : activeTab === 'cli'
          ? CLI_SNIPPET
          : POLICY_YAML_SNIPPET;

  const snippetId = activeTab === 'mcp' ? `mcp-${mcpClient}` : activeTab;

  return (
    <section id="quickstart" className="border-b border-[#E4E4DE] py-16 sm:py-20">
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

        {/* Main Integration Tabs */}
        <div
          role="tablist"
          aria-label="Integration modes"
          className="mt-8 flex flex-wrap gap-2 border-b border-[#E4E4DE] pb-3"
        >
          {(
            [
              ['mcp', copy.tabs.mcp],
              ['sdk', copy.tabs.sdk],
              ['cli', copy.tabs.cli],
              ['policy', copy.tabs.policy],
            ] as [IntegrationTab, string][]
          ).map(([id, label]) => {
            const selected = activeTab === id;
            return (
              <button
                key={id}
                id={`quickstart-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(id)}
                className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors ${
                  selected
                    ? 'bg-[#111315] text-white'
                    : 'border border-[#E4E4DE] bg-white text-[#4B5563] hover:text-[#111315]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Code Terminal Column */}
          <div className={activeTab === 'mcp' ? 'min-w-0 lg:col-span-7' : 'min-w-0 lg:col-span-12'}>
            <div className="terminal-panel overflow-hidden rounded-lg">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262B31] px-4 py-3">
                {activeTab === 'mcp' ? (
                  <div
                    role="tablist"
                    aria-label="MCP client config"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {(Object.keys(MCP_CLIENT_CONFIGS) as McpClientId[]).map((clientId) => {
                      const selected = mcpClient === clientId;
                      return (
                        <button
                          key={clientId}
                          id={`mcp-client-${clientId}`}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setMcpClient(clientId)}
                          className={`rounded px-2.5 py-1 font-mono text-xs transition-colors ${
                            selected
                              ? 'bg-[#0F766E] text-white'
                              : 'text-[#9CA3AF] hover:bg-[#1E2328] hover:text-white'
                          }`}
                        >
                          {MCP_CLIENT_CONFIGS[clientId].label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 font-mono text-xs text-[#9CA3AF]">
                    <Terminal className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                    <span>
                      {activeTab === 'sdk'
                        ? 'examples/01_quickstart.py'
                        : activeTab === 'cli'
                          ? 'bash'
                          : 'configs/policy.default.yaml'}
                    </span>
                  </div>
                )}

                <button
                  id={`copy-btn-${snippetId}`}
                  type="button"
                  onClick={() => handleCopy(snippetId, activeSnippet)}
                  className="inline-flex items-center gap-1.5 rounded border border-[#343B43] bg-[#1E2328] px-2.5 py-1 font-mono text-xs text-[#E5E7EB] transition-colors hover:border-[#4B5563] hover:bg-[#262B31]"
                >
                  {copiedId === snippetId ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                      <span>{copy.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.copy}</span>
                    </>
                  )}
                </button>
              </div>

              {activeTab === 'mcp' && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262B31] bg-[#101215] px-4 py-2 font-mono text-[11px] text-[#9CA3AF]">
                  <span>{MCP_CLIENT_CONFIGS[mcpClient].fileHint}</span>
                  <span>Install: pip install -e &quot;.[mcp]&quot;</span>
                </div>
              )}

              <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-[#E5E7EB]">
                <code>{activeSnippet}</code>
              </pre>
            </div>
          </div>

          {/* Exposed MCP Tools Summary when MCP tab active */}
          {activeTab === 'mcp' && (
            <div className="min-w-0 lg:col-span-5">
              <div className="surface-card h-full rounded-lg p-5">
                <h3 className="font-display text-base font-semibold text-[#111315]">
                  {copy.mcpToolsTitle}
                </h3>

                <div className="mt-4 divide-y divide-[#E4E4DE]">
                  {mcpTools.map((tool) => (
                    <div key={tool.name} className="py-3 first:pt-0 last:pb-0">
                      <code className="font-mono text-xs font-semibold text-[#0F766E]">
                        {tool.name}
                      </code>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                        {tool.desc}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t border-[#E4E4DE] pt-4 text-xs leading-relaxed text-[#4B5563]">
                  <p>{copy.mcpSkillNote}</p>
                  <a
                    href={SITE_CONFIG.PLUGIN_DOCS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block font-mono text-xs font-medium text-[#0F766E] underline decoration-[#0F766E]/40 underline-offset-4 hover:decoration-[#0F766E]"
                  >
                    plugin/SKILL.md &amp; plugin/README.md ↗
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

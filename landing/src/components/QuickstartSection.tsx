import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Terminal } from 'lucide-react';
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
          ? 'Validates outbound drafts with L5 OutputDLPValidator against Markdown pixel exfiltration, API keys (sk-, AKIA*), and CANARY_* tokens.'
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
    <section
      id="quickstart"
      className="border-b border-[var(--rule-dark)] bg-[var(--bg-plate)] py-16 text-[var(--ink-on-dark)] sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink-on-dark)] sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-3.5 max-w-[60ch] text-base leading-[1.68] text-[var(--ink-on-dark-muted)]">
            {copy.subtitle}
          </p>
        </div>

        {/* Main Integration Tabs */}
        <div
          role="tablist"
          aria-label="Integration modes"
          className="mt-10 flex flex-wrap gap-2 border-b border-[var(--rule-dark)] pb-4"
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
                className={`state-transition rounded-md px-4 py-2 text-xs font-semibold ${
                  selected
                    ? 'bg-[var(--bg-sheet)] text-[var(--ink)]'
                    : 'border border-[var(--rule-dark)] bg-[var(--bg-plate-elevated)] text-[var(--ink-on-dark-muted)] hover:text-[var(--ink-on-dark)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Code Plate Column */}
          <div className={activeTab === 'mcp' ? 'min-w-0 lg:col-span-7' : 'min-w-0 lg:col-span-12'}>
            <div className="overflow-hidden rounded-lg border border-[var(--rule-dark)] bg-[#11100E]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule-dark)] px-4 py-3">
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
                          className={`state-transition rounded px-2.5 py-1 font-mono text-xs ${
                            selected
                              ? 'bg-[var(--accent-shield)] text-white'
                              : 'text-[var(--ink-on-dark-muted)] hover:bg-[var(--bg-plate-elevated)] hover:text-[var(--ink-on-dark)]'
                          }`}
                        >
                          {MCP_CLIENT_CONFIGS[clientId].label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink-on-dark-muted)]">
                    <Terminal
                      className="h-3.5 w-3.5 text-[var(--accent-shield-on-dark)]"
                      aria-hidden="true"
                    />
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
                  className="state-transition inline-flex items-center gap-1.5 rounded border border-[var(--rule-dark)] bg-[var(--bg-plate-elevated)] px-3 py-1 font-mono text-xs text-[var(--ink-on-dark)] hover:border-[var(--ink-on-dark-muted)]"
                >
                  {copiedId === snippetId ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-[var(--accent-shield-on-dark)]"
                        aria-hidden="true"
                      />
                      <span>{copy.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.copy}</span>
                    </>
                  )}
                </button>
                <span className="sr-only" aria-live="polite">
                  {copiedId === snippetId ? copy.copied : ''}
                </span>
              </div>

              {activeTab === 'mcp' && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule-dark)] bg-[#161512] px-4 py-2 font-mono text-[11px] text-[var(--ink-on-dark-muted)]">
                  <span>{MCP_CLIENT_CONFIGS[mcpClient].fileHint}</span>
                  <span>pip install -e &quot;.[mcp]&quot;</span>
                </div>
              )}

              <pre className="overflow-x-auto p-5 font-mono text-xs leading-[1.7] tracking-[0.01em] text-[var(--ink-on-dark)]">
                <code>{activeSnippet}</code>
              </pre>
            </div>
          </div>

          {/* Ruled Reference Column when MCP tab active (Zero Nested Cards) */}
          {activeTab === 'mcp' && (
            <div className="min-w-0 lg:col-span-5">
              <div className="border-t border-[var(--rule-dark)] pt-5">
                <h3 className="font-display text-xl font-semibold text-[var(--ink-on-dark)]">
                  {copy.mcpToolsTitle}
                </h3>

                <dl className="mt-5 divide-y divide-[var(--rule-dark)] border-y border-[var(--rule-dark)]">
                  {mcpTools.map((tool) => (
                    <div key={tool.name} className="py-4">
                      <dt className="font-mono text-xs font-semibold text-[var(--accent-shield-on-dark)]">
                        {tool.name}
                      </dt>
                      <dd className="mt-1.5 text-sm leading-relaxed text-[var(--ink-on-dark-muted)]">
                        {tool.desc}
                      </dd>
                    </div>
                  ))}
                </dl>

                <p className="mt-4 text-sm leading-relaxed text-[var(--ink-on-dark-muted)]">
                  {copy.mcpSkillNote}
                </p>

                <a
                  href={SITE_CONFIG.PLUGIN_DOCS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group mt-3 inline-flex items-center gap-1 font-mono text-xs font-medium text-[var(--accent-shield-on-dark)] underline decoration-[var(--accent-shield-on-dark)]/45 hover:decoration-[var(--accent-shield-on-dark)]"
                >
                  <span>plugin/SKILL.md &amp; plugin/README.md</span>
                  <ArrowUpRight className="hover-shift-child h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

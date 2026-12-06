import { SITE_CONFIG } from '../config';
import { Wipe } from './Wipe';
import type { Copy } from '../data/copy';

const README = `${SITE_CONFIG.GITHUB_REPO_URL}#readme`;

// Verbatim from README.md, "Protect Your Agent in ~15 Lines".
const CODE: (string | { hl: string })[][] = [
  ['from agentshield import AgentShield, ImpactLevel, SensitivityLevel, TrustLevel'],
  ['from agentshield.core.config import ShieldConfig'],
  [''],
  ['shield = AgentShield(config=ShieldConfig.from_yaml("configs/policy.default.yaml"))'],
  [''],
  ['@shield.tool(trust=TrustLevel.', { hl: 'UNTRUSTED' }, ', impact=ImpactLevel.LOW)'],
  ['def read_email(email_id: str) -> str: ...'],
  [''],
  ['@shield.tool(trust=TrustLevel.TRUSTED, sensitivity=SensitivityLevel.', { hl: 'CONFIDENTIAL' }, ')'],
  ['def query_db(query: str) -> str: ...'],
  [''],
  ['@shield.tool(trust=TrustLevel.TRUSTED, impact=ImpactLevel.HIGH, ', { hl: 'egress=True' }, ')'],
  ['def send_email(to: str, subject: str, body: str) -> str: ...'],
  [''],
  ['result = shield.run("Read email #1 and summarize it.")'],
];

// Verbatim from configs/policy.default.yaml (policy block, abridged to the rules).
const POLICY = [
  ['allowed_email_recipients:', ''],
  ['  - "*@corp.internal"', ''],
  ['intent_capability_lock:', 'true'],
  ['deny_confidential_egress_when_tainted:', 'true'],
  ['deny_untrusted_driven_high_impact:', 'true'],
  ['require_hitl_for_high_impact_after_untrusted:', 'true'],
  ['block_markdown_image_exfil:', 'true'],
];

const MCP_JSON = `{
  "mcpServers": {
    "agentshield": {
      "command": "agentshield-mcp",
      "args": []
    }
  }
}`;

export function Quickstart({ t }: { t: Copy }) {
  const cmdHref = [
    `${SITE_CONFIG.GITHUB_REPO_URL}#mcp-security-server--plugin`,
    `${SITE_CONFIG.GITHUB_REPO_URL}#cli-usage--research-reproduction`,
    README,
    SITE_CONFIG.PLUGIN_DOCS_URL,
  ];
  return (
    <section id="quickstart" className="qs" aria-labelledby="qs-h" data-wipe="rtl">
      <Wipe mode="rtl" bg="var(--bone)" />
      <div className="wrap">
        <h2 id="qs-h" className="sec-h">
          {t.qs.title}
        </h2>
        <p className="sec-lead">{t.qs.lead}</p>

        <figure className="qs-code">
          <pre tabIndex={0} aria-label="AgentShield Python example">
            <code>
              {CODE.map((line, i) => (
                <span key={i} className="ln">
                  <span className="ln-no" aria-hidden="true">
                    {String(i + 1).padStart(2, ' ')}
                  </span>
                  {line.map((part, j) =>
                    typeof part === 'string' ? part : <mark key={j}>{part.hl}</mark>,
                  )}
                  {'\n'}
                </span>
              ))}
            </code>
          </pre>
          <figcaption>{t.qs.codeCaption}</figcaption>
        </figure>

        <h3 className="qs-sub">{t.qs.cmdTitle}</h3>
        <ul className="qs-cmds">
          {t.qs.cmds.map(([cmd, desc], i) => (
            <li key={cmd}>
              <a href={cmdHref[i]} target="_blank" rel="noopener noreferrer" className="cmd">
                <span aria-hidden="true">$ </span>
                {cmd}
              </a>
              <span className="cmd-desc">
                {desc}
                {i === 2 && (
                  <>
                    {' '}
                    <a href={SITE_CONFIG.LIVE_LAB_URL} target="_blank" rel="noopener noreferrer">
                      {t.qs.hostedLab} ↗
                    </a>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>

        <div className="qs-two" data-wipe="center">
          <Wipe mode="center" bg="#10120f" tone="amber" />
          <div>
            <h3 className="qs-sub">{t.qs.policyTitle}</h3>
            <p className="qs-p">{t.qs.policyLead}</p>
            <pre className="qs-yaml" tabIndex={0} aria-label="policy.default.yaml">
              <code>
                {POLICY.map(([k, v]) => (
                  <span key={k} className="ln">
                    {k}
                    {v && <b> {v}</b>}
                    {'\n'}
                  </span>
                ))}
              </code>
            </pre>
            <p className="links">
              <a href={SITE_CONFIG.DEFAULT_POLICY_URL} target="_blank" rel="noopener noreferrer">
                configs/policy.default.yaml ↗
              </a>
            </p>
          </div>
          <div>
            <h3 className="qs-sub">{t.qs.mcpTitle}</h3>
            <dl className="qs-tools">
              {t.qs.tools.map(([name, desc]) => (
                <div key={name}>
                  <dt>
                    <code>{name}</code>
                  </dt>
                  <dd>{desc}</dd>
                </div>
              ))}
            </dl>
            <pre className="qs-yaml" tabIndex={0} aria-label={t.qs.mcpConfig}>
              <code>{MCP_JSON}</code>
            </pre>
            <p className="links">
              <a href={SITE_CONFIG.PLUGIN_DOCS_URL} target="_blank" rel="noopener noreferrer">
                {t.qs.clientsLink} ↗
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

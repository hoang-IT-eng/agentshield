// ============================================================================
// Centralized deployment links for AgentShield Landing Page
// Replace LIVE_LAB_URL below with your deployed Streamlit Community Cloud URL.
// ============================================================================
export const LIVE_LAB_URL =
  'https://hoang-it-eng-agentshield-playgroundapp-fxtvtp.streamlit.app/';

export const GITHUB_REPO_URL = 'https://github.com/hoang-IT-eng/agentshield';

export const SITE_CONFIG = {
  LIVE_LAB_URL,
  GITHUB_REPO_URL,
  PAPER_URL: `${GITHUB_REPO_URL}/blob/main/docs/paper_draft.md`,
  THREAT_MODEL_URL: `${GITHUB_REPO_URL}/blob/main/docs/threat_model.md`,
  PHASE5_REPORT_URL: `${GITHUB_REPO_URL}/blob/main/docs/phase5_experiment_report.md`,
  PLUGIN_DOCS_URL: `${GITHUB_REPO_URL}/tree/main/plugin`,
  DEFAULT_POLICY_URL: `${GITHUB_REPO_URL}/blob/main/configs/policy.default.yaml`,
} as const;

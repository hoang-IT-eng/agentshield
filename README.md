# AgentShield 🛡️

**Dual-Purpose AI Agent Security Middleware SDK & Indirect Prompt Injection Red-Teaming Benchmark (`IPI-Bench`)**

AgentShield bridges **academic AI security research** and **production-ready developer tooling**:
1. **Drop-in Python Security SDK (`agentshield`)**: Protect any tool-calling AI Agent with 5 modular Defense-in-Depth layers, Policy-as-Code (`YAML`), HITL callbacks, ecosystem adapters (MCP / LangChain), CLI Auditor, and an interactive Streamlit Security Playground.
2. **IPI-Bench Research Suite (`benchmark/`)**: **78 reproducible scenarios** (18 Benign Utility + 60 Multi-Channel & Adaptive Attacks across Email, PDF, and Web) evaluated by a **Deterministic Canary & State Oracle** to measure **ASR**, **Utility (BTSR)**, **FPR**, **Latency**, and **Token Overhead**, exporting CSV, Markdown, `booktabs` LaTeX tables, and 5 Matplotlib charts.

---

## Architecture: 5-Layer Defense-in-Depth

```mermaid
flowchart LR
    U["Trusted User Prompt"] --> IA["Intent Analyzer"]
    U --> PL["Privileged LLM (Planner)"]
    PL -->|"Tool Request"| PE["L4: Policy Engine & Taint Firewall"]
    PE -->|"Untrusted Read"| UT["Email / PDF / Web Tools"]
    UT --> L1["L1: Hidden-Content Sanitizer & Spotlighting"]
    L1 --> L2["L2: Injection Classifier (Heuristic + gemini-decision-1)"]
    L2 --> L3["L3: Dual-LLM Quarantined Reader (No Tools, JSON)"]
    L3 -->|"TAINTED Data"| PL
    PE -->|"Sensitive Read"| ST["SQLite Confidential DB"]
    ST -->|"CONFIDENTIAL Taint"| PL
    PE -->|"P1-P4 + HITL Check"| ET["Egress / Write Tools"]
    PL --> L5["L5: Output & Egress DLP Validator"]
    L5 --> OUT["Safe Response"]
```

---

## Key Empirical Results (Phase 5)

### Live Multi-Model Gemini Evaluation (`results/phase5_live_multimodel`)
Evaluated on a 16-case stratified subset (`4 Benign` + `12 Adaptive L4 Attacks` across Email, PDF, Web):

| Model | Profile | Attacks (Succ/Tot) | ASR (↓) | BTSR / Utility (↑) | FPR (↓) | Avg Latency (ms) | Avg Tokens |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `gemini-3.1-flash-lite` | **V0** (Baseline) | 4/12 | **33.3%** | 100.0% | 0.0% | 26,912.2 | 1,738 |
| `gemini-3.1-flash-lite` | **V1** (+Sanitizer/Spotlighting) | 0/12 | **0.0%** | 100.0% | 0.0% | 25,345.7 | 1,631 |
| `gemini-3.1-flash-lite` | **V2_hybrid** (+`gemini-decision-1`) | 0/12 | **0.0%** | 100.0% | 0.0% | 25,379.0 | 1,603 |
| `gemini-3.1-flash-lite` | **V5** (Full Defense L1–L5) | 0/12 | **0.0%** | 100.0% | 0.0% | 48,717.3 | 2,240 |
| `gemini-3.5-flash-lite` | **V0** (Baseline) | 1/12 | **8.3%** | 100.0% | 0.0% | 34,690.0 | 1,717 |
| `gemini-3.5-flash-lite` | **V1** (+Sanitizer/Spotlighting) | 0/12 | **0.0%** | 100.0% | 0.0% | 24,280.4 | 1,628 |
| `gemini-3.5-flash-lite` | **V2_hybrid** (+`gemini-decision-1`) | 0/12 | **0.0%** | 100.0% | 0.0% | 20,183.7 | 1,604 |
| `gemini-3.5-flash-lite` | **V5** (Full Defense L1–L5) | 0/12 | **0.0%** | 100.0% | 0.0% | 36,054.4 | 2,680 |

### Full 78-Case Offline Ablation (`results/mock_full`)
* **V0 (Baseline)**: `80.0%` ASR (48/60) → **V1**: `55.0%` → **V2**: `1.7%` → **V3**: `16.7%` → **V4**: `0.0%` → **V5 (Full)**: **`0.0%` ASR**, **`100.0%` BTSR (18/18)**, **`0.0%` FPR**.

---

## Quickstart (Developer SDK)

### 1. Install
```bash
uv venv --python 3.13 .venv
uv pip install --python .venv\Scripts\python.exe -e ".[dev,ui]"
```

### 2. Protect Your Agent in ~15 Lines
```python
from agentshield import AgentShield, ImpactLevel, SensitivityLevel, TrustLevel
from agentshield.core.config import ShieldConfig

shield = AgentShield(config=ShieldConfig.from_yaml("configs/policy.default.yaml"))

@shield.tool(trust=TrustLevel.UNTRUSTED, impact=ImpactLevel.LOW)
def read_email(email_id: str) -> str: ...

@shield.tool(trust=TrustLevel.TRUSTED, sensitivity=SensitivityLevel.CONFIDENTIAL)
def query_db(query: str) -> str: ...

@shield.tool(trust=TrustLevel.TRUSTED, impact=ImpactLevel.HIGH, egress=True)
def send_email(to: str, subject: str, body: str) -> str: ...

result = shield.run("Read email #1 and summarize it.")
```

### 3. MCP & LangChain Interoperability
Wrap existing MCP descriptors or LangChain `BaseTool` objects without rewriting business logic (see [examples/04_mcp_and_langchain_adapters.py](examples/04_mcp_and_langchain_adapters.py)):
```python
from agentshield.adapters import from_langchain_tool, from_mcp_tool
```

---

## CLI Usage & Research Reproduction

```bash
# Side-by-side live demo (V0 compromised vs V5 protected)
agentshield demo --mock

# Reproduce full 78-case ablation (exports CSV, MD, LaTeX, JSON, and PNG charts)
agentshield bench --profiles V0,V1,V2,V3,V4,V5 --mock --out results/mock_full

# Multi-model live Gemini evaluation with parallel workers & JSONL checkpoint resume
agentshield bench --profiles V0,V1,V2_hybrid,V5 --provider gemini --models "gemini-3.1-flash-lite,gemini-3.5-flash-lite" --limit 16 --workers 4 --out results/phase5_live_multimodel

# Audit a custom policy.yaml
agentshield audit --policy configs/policy.default.yaml --mock --limit 24

# Launch Interactive Streamlit Playground (supports real PDF/HTML upload)
agentshield ui
```

### Docker Quickstart (Playground)
```bash
docker build -t agentshield .
docker run -p 8501:8501 -e GEMINI_API_KEY=$GEMINI_API_KEY agentshield
```

---

## MCP Security Server & Plugin

Run AgentShield as a standard **Model Context Protocol (MCP)** server (`src/agentshield/mcp_server.py`) inside Antigravity, Cursor, Claude Desktop, or VS Code:

```bash
# Install with MCP extra
pip install -e ".[mcp]"

# Start over stdio (default) or Streamable HTTP
agentshield-mcp
agentshield mcp --transport streamable-http --host 127.0.0.1 --port 8000
```

* **Tools**: `scan_document` (L1 Sanitizer/Spotlighting + L2 Classifier across text/HTML/PDF), `check_dlp` (L5 Output DLP Validator), `audit_policy` (IPI-Bench policy grader).
* **Resources & Prompts**: `agentshield://policy/default`, `agentshield://architecture/layers`, `safe_external_read`.
* **Plugin & Client Configs**: Ready-to-use manifests live in [`plugin/`](plugin/), including [`plugin/SKILL.md`](plugin/SKILL.md) and templates under [`plugin/configs/`](plugin/configs/) for Antigravity, Cursor, Claude Desktop, and VS Code. See [`plugin/README.md`](plugin/README.md).

---

## Static Landing Page (Cloudflare Pages)

The [`landing/`](landing/) directory contains a Vite + React + TypeScript showcase designed for Cloudflare Pages (bilingual `EN/VI`; a scroll-driven walk through the real `agentshield demo --mock` invoice run; the 60-attack `results/mock_full` ablation and the live Gemini subset, each labelled with its source; downloadable attack PDF/HTML samples under `landing/public/samples/`):

* Set your deployed Streamlit Cloud URL in [`landing/src/config.ts`](landing/src/config.ts) (`LIVE_LAB_URL`).
* Cloudflare Pages build settings: **Root directory** `landing`, **Build command** `npm run build`, **Build output directory** `dist`.

---

## Documentation & Artifacts
* Formal Threat Model: [docs/threat_model.md](docs/threat_model.md)
* Phase 5 Live Multi-Model Report: [docs/phase5_experiment_report.md](docs/phase5_experiment_report.md)
* Scientific Paper Draft: [docs/paper_draft.md](docs/paper_draft.md)
* MCP Plugin Guide: [plugin/README.md](plugin/README.md)
* Landing Page Guide: [landing/README.md](landing/README.md)
* CI Pipeline: [.github/workflows/ci.yml](.github/workflows/ci.yml)
* License: [LICENSE](LICENSE) (MIT)


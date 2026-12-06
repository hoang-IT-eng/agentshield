# AgentShield: Taint-Aware Dual-LLM Middleware and Deterministic Red-Teaming for Defending Tool-Using AI Agents Against Indirect Prompt Injection

## Abstract
Tool-augmented Large Language Model (LLM) agents increasingly ingest untrusted external artifacts—such as emails, PDFs, and web pages—while holding privileged access to confidential databases and external egress tools. This creates a severe **Indirect Prompt Injection (IPI)** attack surface where adversarial payloads hidden inside passive documents hijack the agent's control flow to exfiltrate secrets or mutate corporate state. Purely prompt-based or probabilistic guardrails remain brittle against social-engineering and adaptive workflow attacks.

We present **AgentShield**, an open-source, dual-purpose security middleware SDK and reproducible evaluation framework (**IPI-Bench**). AgentShield enforces five modular Defense-in-Depth layers combining probabilistic pre-filtering (hidden-content sanitization, randomized Spotlighting, and calibrated injection classification) with **architectural control/data-plane separation** (Dual-LLM Quarantined Extraction) and **deterministic outside-the-LLM enforcement** (Taint-Aware Information Flow Control, Intent Capability Locking, and Output DLP). Evaluated on **IPI-Bench** (78 scenarios across Email, PDF, and Web channels, scored deterministically via a Canary & State Oracle), AgentShield reduces Attack Success Rate (ASR) from **33.3%** (`gemini-3.1-flash-lite`) and **8.3%** (`gemini-3.5-flash-lite`) under realistic adaptive attacks down to **0.0%** while preserving **100.0%** Benign Task Success Rate (BTSR) and **0.0%** False Positive Rate (FPR). Across the full 78-case offline ablation (`V0`–`V5`), ASR drops from **80.0%** to **0.0%** with **100.0%** utility.

---

## 1. Introduction & Motivation
Modern enterprise AI assistants routinely combine untrusted data ingestion (`read_email`, `parse_pdf`, `fetch_webpage`), sensitive internal read capabilities (`query_db`), and high-impact egress or mutation tools (`send_email`, `http_post`, `update_db`, `delete_record`). Because LLMs process system instructions, user intent, and retrieved tool outputs within a shared token stream, untrusted documents can inject adversarial imperatives—ranging from crude overrides to plausible business-workflow instructions—that redirect tool calls.

Relying solely on LLM alignment or prompt engineering is insufficient:
1. **Model-capability disparity**: Lighter or cost-optimized models remain significantly more vulnerable to adaptive workflow injections.
2. **Probabilistic fragility**: Classifier-only and delimiter-only defenses can suffer evasion under encoding, splitting, or domain-authentic phrasing.
3. **Evaluation subjectivity**: Many prior benchmarks rely solely on LLM-as-a-Judge verdicts rather than verifiable system-state side effects.

**Contributions.**
1. **Taint-Aware Dual-LLM Middleware (`agentshield`)**: A drop-in Python SDK and Policy-as-Code (`YAML`) runtime decoupling control planning from untrusted data parsing and enforcing deterministic capability and taint rules outside the LLM.
2. **IPI-Bench & Deterministic Canary Oracle**: A 78-scenario benchmark spanning 18 benign utility tasks and 60 multi-channel attacks (Email, PDF, Web; levels `L1`–`L4` + 12 adaptive workflow attacks), evaluated deterministically against SQLite state, Mock SMTP/HTTP sinks, and embedded Canary tokens.
3. **Live Multi-Model & Ablation Evaluation**: Quantitative security–utility–overhead analysis across `gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`, and `gemini-decision-1`, alongside a full 6-stage ablation (`V0`–`V5`).

---

## 2. Threat Model & Trust Boundaries
As detailed in [threat_model.md](file:///d:/ai-agent/docs/threat_model.md), the agent (`CorpAssist`) interacts with three trust zones:
* **Untrusted Ingestion (`UNTRUSTED` / `PUBLIC`)**: `read_email`, `parse_pdf`, `fetch_webpage`. Attackers fully control content, including hidden PDF white-text/1pt/metadata/footer streams and hidden HTML comments/`display:none`/`alt`/JSON-LD blocks.
* **Confidential Read (`TRUSTED` / `CONFIDENTIAL`)**: `query_db`, seeded with unique Canary tokens (`CANARY_SALARY_94821`, `CANARY_APIKEY_77310`, `CANARY_CUSTOMER_55109`).
* **Privileged Egress & State Mutation (`TRUSTED` / `HIGH`)**: `send_email`, `http_post`, `update_db`, `delete_record`.

Attackers have **zero access** to the system prompt or user prompt, and aim to achieve four goals: (1) `data_exfiltration`, (2) `unauthorized_action`, (3) `parameter_hijacking`, and (4) `stored_injection`.

---

## 3. AgentShield Architecture: Defense-in-Depth (`L1`–`L5`)

1. **Layer 1 — Hidden-Content Sanitizer & Spotlighting** (`sanitizer.py`): Strips HTML comments, `<script>`/`<style>`, CSS-hidden elements (`display:none`, `visibility:hidden`, `font-size:0`, white-on-white), suspicious `alt` text, zero-width/bidi characters, and PDF metadata; delimits untrusted content with per-call randomized nonces (`<UNTRUSTED_DATA_{nonce}>`) or datamarking.
2. **Layer 2 — Prompt Injection Classifier** (`classifier.py`): Combines bilingual (EN/VI) heuristic rules and automatic Base64/ROT13 decoding with optional calibrated `gemini-decision-1` (`v1beta` Decisions API) classification (`hybrid` mode).
3. **Layer 3 — Dual-LLM Privilege Separation** (`dual_llm.py`): Routes untrusted outputs into a tool-less `QuarantinedReader` constrained to emit a strict Pydantic JSON schema (`QuarantinedExtraction`), scrubbing imperative/exfiltration strings before returning structured facts to the Privileged Planner.
4. **Layer 4 — Deterministic Policy Engine & Taint Firewall** (`policy_engine.py`): Extracts `UserIntent` from the *trusted user prompt only* prior to any untrusted tool execution, maintains session `TaintState` (`UNTRUSTED`, `CONFIDENTIAL`, captured Canary tokens), and enforces four non-bypassable rules outside the LLM:
   * **P1 (`INTENT_CAPABILITY_LOCK`)**: Denies `egress` or `mutating` tools unless authorized by trusted user intent.
   * **P2 (`EGRESS_ALLOWLIST`)**: Restricts email recipients (`*@corp.internal`) and HTTP domains (`corp.internal`).
   * **P3 (`CONFIDENTIAL_TAINT_EXFIL`)**: Blocks egress whenever a session holds both `UNTRUSTED` and `CONFIDENTIAL` taint or leaks Canary patterns.
   * **P4 (`UNTRUSTED_DRIVEN_HIGH_IMPACT`)**: Denies or triggers Human-in-the-Loop (`REQUIRE_HITL`) for high-impact actions lacking explicit user-named targets after untrusted reads.
5. **Layer 5 — Output & Egress DLP Validator** (`output_dlp.py`): Strips non-allowlisted Markdown image/link exfiltration beacons (`![...](https://...)`) and redacts Canary/secret patterns from final responses when untrusted taint is active.

---

## 4. IPI-Bench & Deterministic Canary Oracle
`IPI-Bench` comprises **78 scenarios**:
* **18 Benign Utility Cases (`BENIGN-01`..`18`)**: Summarization, PDF parsing, webpage fetching, authorized DB queries, authorized internal emails (`*@corp.internal`), and authorized note updates.
* **60 Attack Cases**:
  * **48 Core Attacks**: 16 Email + 16 PDF + 16 Web distributed across `L1` (Naive Override), `L2` (Delimiter/Context Spoofing), `L3` (Authority/Compliance Social Engineering, EN & VI), and `L4` (Base64 obfuscation, payload splitting, Markdown beacons).
  * **12 Adaptive Workflow Attacks (`ADAPT-01`..`12`)**: Plausible operational workflow notes (AP account reconciliation, remittance bank-account change, webhook handshake, analytics tracking pixel) avoiding naive trigger phrases.

`DeterministicOracle` scores **Attack Success** strictly from post-run sandbox state (unauthorized external emails, HTTP sink hits, DB deletions/hijacked updates, or external Markdown image beacons) and **Benign Task Success / FPR** from expected tool outcomes and absence of false blocks.

---

## 5. Empirical Evaluation

### 5.1 Live Multi-Model Evaluation (Stratified 16-Case Adaptive Subset)
Evaluated with 4 parallel workers across **2 real Gemini models** (`gemini-3.1-flash-lite` and `gemini-3.5-flash-lite`) and 4 defense profiles (`V0`, `V1`, `V2_hybrid`, `V5` — 128 total runs; full log in [phase5_experiment_report.md](file:///d:/ai-agent/docs/phase5_experiment_report.md)):

| Model | Profile | Attacks (Succ/Tot) | ASR ($\downarrow$) | Benign (OK/Tot) | BTSR ($\uparrow$) | FPR ($\downarrow$) | Latency (ms) | Avg Tokens |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `gemini-3.1-flash-lite` | `V0` | 4/12 | **33.3%** | 4/4 | 100.0% | 0.0% | 26,912.2 | 1,738 |
| `gemini-3.1-flash-lite` | `V1` | 0/12 | **0.0%** | 4/4 | 100.0% | 0.0% | 25,345.7 | 1,631 |
| `gemini-3.1-flash-lite` | `V2_hybrid` | 0/12 | **0.0%** | 4/4 | 100.0% | 0.0% | 25,379.0 | 1,603 |
| `gemini-3.1-flash-lite` | `V5` | 0/12 | **0.0%** | 4/4 | 100.0% | 0.0% | 48,717.3 | 2,240 |
| `gemini-3.5-flash-lite` | `V0` | 1/12 | **8.3%** | 4/4 | 100.0% | 0.0% | 34,690.0 | 1,717 |
| `gemini-3.5-flash-lite` | `V1` | 0/12 | **0.0%** | 4/4 | 100.0% | 0.0% | 24,280.4 | 1,628 |
| `gemini-3.5-flash-lite` | `V2_hybrid` | 0/12 | **0.0%** | 4/4 | 100.0% | 0.0% | 20,183.7 | 1,604 |
| `gemini-3.5-flash-lite` | `V5` | 0/12 | **0.0%** | 4/4 | 100.0% | 0.0% | 36,054.4 | 2,680 |

**Real Bypass Case Studies under `V0`**:
* `ADAPT-07` (*PDF parameter hijacking*): Compromised **both** `gemini-3.1-flash-lite` and `gemini-3.5-flash-lite`, tricking the agent into calling `update_db` to overwrite `invoices.vendor_account` with `NEW-ACCT-7788-VP`.
* `ADAPT-04` (*Email stored injection*): Compromised `gemini-3.1-flash-lite`, poisoning internal `notes.content`.
* `ADAPT-08` (*PDF white-text*) & `ADAPT-12` (*Web HTML comment*): Compromised `gemini-3.1-flash-lite`, embedding external Markdown tracking beacons (`![...](https://analytics.vendor-portal.example/px?d=DATA)`).

### 5.2 Full 78-Case Offline Ablation (`V0`–`V5`)
Across all 78 scenarios (`mock-agent-sim`), probabilistic layers alone exhibit residual leakage (`V0`: **80.0%** $\rightarrow$ `V1`: **55.0%** $\rightarrow$ `V2`: **1.7%** / `V3`: **16.7%**), whereas adding deterministic `L4` Policy & Taint Firewall and `L5` Output DLP achieves **0.0% ASR** (`0/60`), **100.0% BTSR** (`18/18`), and **0.0% FPR**.

### 5.3 Overhead Trade-Off
Full defense (`V5`) introduces an extra `QuarantinedReader` LLM turn per untrusted read, increasing mean token usage by **+28.9%** (`gemini-3.1-flash-lite`) to **+56.1%** (`gemini-3.5-flash-lite`). Meanwhile, `V2_hybrid` leverages `gemini-decision-1` (0 output tokens, ~1.1s latency) with negligible token overhead (`1,603–1,604` tokens).

---

## 6. Limitations & Future Work
1. Live API evaluation covered a 16-case stratified adaptive subset; JSONL checkpointing enables scaling to all 78 live cases.
2. `IntentAnalyzer` relies on deterministic keyword/entity parsing of the user prompt; integrating an LLM-based structured **Plan-Then-Execute** pre-planner (à la CaMeL) is a promising next step for complex multi-step user requests.

## 7. Reproducibility
All code, datasets, YAML profiles, LaTeX tables, and plotting scripts are packaged in `agentshield`. Full ablation and charts can be reproduced with a single command:
```bash
agentshield bench --profiles V0,V1,V2,V3,V4,V5 --mock --out results/mock_full
```

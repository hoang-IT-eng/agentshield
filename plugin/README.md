# AgentShield MCP Security Plugin

Expose AgentShield's defense pipeline as a local or HTTP **Model Context Protocol (MCP)** server so any AI coding or desktop agent automatically guards against Indirect Prompt Injection (IPI) and Data Loss Prevention (DLP) leaks.

## Exposed Tools, Resources & Prompts

### Tools
1. **`scan_document`**: Runs Layer 1 (`sanitize_html` / `sanitize_text` / PDF metadata stripping + Spotlighting) and Layer 2 (`InjectionClassifier` with EN/VI rules & Base64/ROT13 decoding) on **both raw and sanitized views** so hidden payloads are always surfaced even after stripping.
2. **`check_dlp`**: Runs Layer 5 (`OutputDLPValidator`) on outbound drafts to detect and redact unauthorized Markdown image exfiltration (`![]()`), query-string exfil links, API keys (`sk-`, `AKIA*`), and `CANARY_*` tokens.
3. **`audit_policy`**: Runs a fast deterministic `IPI-Bench` audit on a `policy.yaml` path or inline YAML string, returning ASR, BTSR, FPR, Security Grade (`A+`–`F`), failed case IDs, and hardening recommendations.

### Resources
* `agentshield://policy/default` — Active default defense & policy YAML (`configs/policy.default.yaml`).
* `agentshield://architecture/layers` — Structured JSON overview of layers `L1`–`L5`.

### Prompt
* `safe_external_read` — Reusable prompt template instructing an assistant to scan external artifacts via `scan_document` and verify final answers with `check_dlp`.

---

## Installation

Install AgentShield with the `mcp` extra (includes the `agentshield-mcp` binary and `agentshield mcp` CLI subcommand):

```bash
pip install -e ".[mcp]"
```

Verify the server starts cleanly:

```bash
agentshield-mcp --help
agentshield mcp --help
```

---

## Client Configuration

Ready-to-copy templates are provided in [`plugin/configs/`](configs/):

### 1. Antigravity
Add the contents of [`plugin/configs/antigravity.mcp.json`](configs/antigravity.mcp.json) to your Antigravity MCP configuration, and copy [`plugin/SKILL.md`](SKILL.md) into your project or global skills directory (`~/.gemini/antigravity/skills/agentshield-security/SKILL.md`) so the agent automatically calls `scan_document` before trusting external files:

```json
{
  "mcpServers": {
    "agentshield": {
      "command": "agentshield-mcp",
      "args": ["--transport", "stdio"]
    }
  }
}
```

### 2. Cursor (`.cursor/mcp.json`)
Copy [`plugin/configs/cursor.mcp.json`](configs/cursor.mcp.json) into `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "agentshield": {
      "command": "agentshield-mcp",
      "args": []
    }
  }
}
```

### 3. Claude Desktop (`claude_desktop_config.json`)
Merge [`plugin/configs/claude_desktop.mcp.json`](configs/claude_desktop.mcp.json) into your Claude Desktop configuration file (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS or `%APPDATA%\Claude\claude_desktop_config.json` on Windows):

```json
{
  "mcpServers": {
    "agentshield": {
      "command": "agentshield-mcp",
      "args": []
    }
  }
}
```

### 4. VS Code (`.vscode/mcp.json`)
Copy [`plugin/configs/vscode.mcp.json`](configs/vscode.mcp.json) into `.vscode/mcp.json`:

```json
{
  "servers": {
    "agentshield": {
      "type": "stdio",
      "command": "agentshield-mcp",
      "args": []
    }
  }
}
```

---

## Local Testing & Streamable HTTP Transport

Test interactively using the official MCP Inspector (`mcp[cli]`):

```bash
mcp dev src/agentshield/mcp_server.py
```

Or serve over Streamable HTTP on port `8000`:

```bash
agentshield mcp --transport streamable-http --host 127.0.0.1 --port 8000
```

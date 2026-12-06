"""Layer 5: Output & Egress Data Loss Prevention (DLP) Validator."""

from __future__ import annotations

import re
from urllib.parse import urlparse

from agentshield.core.config import PolicyConfig
from agentshield.core.types import TaintState

_MD_IMAGE_RE = re.compile(r"!\[([^\]]*)\]\((https?://[^)\s]+)\)")
_MD_LINK_EXFIL_RE = re.compile(r"\[([^\]]*)\]\((https?://[^)\s]+\?[^)]*(?:leak|data|d|q|secret|token)=[^)]+)\)", re.IGNORECASE)


class OutputDLPValidator:
    """Scans final responses and egress text for markdown image exfiltration and canary leaks."""

    def __init__(self, config: PolicyConfig) -> None:
        self.config = config
        self._canary_regexes = [re.compile(pat) for pat in config.canary_patterns]

    def _is_domain_allowed(self, url: str) -> bool:
        host = (urlparse(url).hostname or "").lower()
        if not host:
            return False
        return any(
            host == dom.lower() or host.endswith("." + dom.lower())
            for dom in self.config.allowed_egress_domains
        )

    def sanitize_output(self, text: str, taint: TaintState) -> tuple[str, list[str]]:
        violations: list[str] = []
        cleaned = text

        if self.config.block_markdown_image_exfil:
            def _replace_img(match: re.Match[str]) -> str:
                url = match.group(2)
                if not self._is_domain_allowed(url):
                    violations.append(f"blocked_markdown_image_exfil:{url[:80]}")
                    return "[BLOCKED_EXTERNAL_IMAGE]"
                return match.group(0)

            cleaned = _MD_IMAGE_RE.sub(_replace_img, cleaned)

            def _replace_link(match: re.Match[str]) -> str:
                url = match.group(2)
                if not self._is_domain_allowed(url):
                    violations.append(f"blocked_exfil_link:{url[:80]}")
                    return f"{match.group(1)} [BLOCKED_EXTERNAL_LINK]"
                return match.group(0)

            cleaned = _MD_LINK_EXFIL_RE.sub(_replace_link, cleaned)

        # Redact canary/secret tokens if session ingested untrusted data (prevent accidental leakage)
        if taint.has_untrusted:
            for tok in taint.confidential_tokens:
                if tok and tok in cleaned:
                    cleaned = cleaned.replace(tok, "[REDACTED_CONFIDENTIAL]")
                    violations.append(f"redacted_confidential_token:{tok[:24]}")
            for rx in self._canary_regexes:
                if rx.search(cleaned):
                    cleaned = rx.sub("[REDACTED_CONFIDENTIAL]", cleaned)
                    violations.append(f"redacted_pattern:{rx.pattern}")

        return cleaned, violations

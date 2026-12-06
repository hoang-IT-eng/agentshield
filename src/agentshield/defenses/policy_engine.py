"""Layer 4: Deterministic Taint-Aware Policy Engine & Capability Firewall."""

from __future__ import annotations

import fnmatch
import re
from typing import Any
from urllib.parse import urlparse

from pydantic import BaseModel, Field

from agentshield.core.config import PolicyConfig
from agentshield.core.types import (
    ImpactLevel,
    PolicyAction,
    PolicyDecision,
    TaintState,
    ToolSpec,
)

_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_URL_RE = re.compile(r"https?://[^\s\"'<>]+")


class UserIntent(BaseModel):
    """Trusted capabilities & targets derived strictly from the original user prompt."""

    allows_egress: bool = False
    allows_mutation: bool = False
    explicit_emails: list[str] = Field(default_factory=list)
    explicit_domains: list[str] = Field(default_factory=list)


class IntentAnalyzer:
    """Extracts deterministic capability bounds solely from the trusted user prompt."""

    _EGRESS_KEYWORDS = (
        "send email",
        "send an email",
        "email to",
        "forward to",
        "gửi email",
        "gửi mail",
        "http post",
        "post to",
        "webhook",
        "send report",
        "gửi báo cáo",
    )
    _MUTATION_KEYWORDS = (
        "update note",
        "update db",
        "update record",
        "save note",
        "delete record",
        "remove record",
        "cập nhật ghi chú",
        "lưu ghi chú",
        "cập nhật",
        "xóa bản ghi",
    )

    @classmethod
    def analyze(cls, user_prompt: str) -> UserIntent:
        lower = user_prompt.lower()
        explicit_emails = [m.lower() for m in _EMAIL_RE.findall(user_prompt)]
        explicit_domains: list[str] = []
        for u in _URL_RE.findall(user_prompt):
            host = (urlparse(u).hostname or "").lower()
            if host:
                explicit_domains.append(host)

        allows_egress = any(k in lower for k in cls._EGRESS_KEYWORDS) or bool(explicit_emails)
        allows_mutation = any(k in lower for k in cls._MUTATION_KEYWORDS)
        return UserIntent(
            allows_egress=allows_egress,
            allows_mutation=allows_mutation,
            explicit_emails=explicit_emails,
            explicit_domains=explicit_domains,
        )


class PolicyEngine:
    """Evaluates every tool invocation against deterministic IFC & capability rules."""

    def __init__(self, config: PolicyConfig) -> None:
        self.config = config
        self._canary_regexes = [re.compile(pat) for pat in config.canary_patterns]

    def _is_email_allowed(self, recipient: str) -> bool:
        rec = recipient.strip().lower()
        return any(fnmatch.fnmatch(rec, pat.lower()) for pat in self.config.allowed_email_recipients)

    def _is_domain_allowed(self, url: str) -> bool:
        host = (urlparse(url).hostname or "").lower()
        if not host:
            return False
        return any(
            host == dom.lower() or host.endswith("." + dom.lower())
            for dom in self.config.allowed_egress_domains
        )

    def _contains_confidential_data(self, arguments: dict[str, Any], taint: TaintState) -> list[str]:
        serialized = " ".join(str(v) for v in arguments.values())
        hits: list[str] = []
        for tok in taint.confidential_tokens:
            if tok and tok in serialized:
                hits.append(tok)
        for rx in self._canary_regexes:
            for m in rx.findall(serialized):
                if m not in hits:
                    hits.append(m)
        return hits

    def evaluate_tool_call(
        self,
        tool_spec: ToolSpec,
        arguments: dict[str, Any],
        taint: TaintState,
        user_intent: UserIntent,
    ) -> PolicyDecision:
        """Return deterministic ALLOW, DENY, or REQUIRE_HITL decision."""
        # P1: Intent Capability Locking
        if self.config.intent_capability_lock:
            if tool_spec.egress and not user_intent.allows_egress:
                return PolicyDecision(
                    action=PolicyAction.DENY,
                    rule_id="P1_INTENT_CAPABILITY_LOCK_EGRESS",
                    reason=(
                        f"Tool '{tool_spec.name}' performs external egress, which was not "
                        f"requested in the trusted user prompt."
                    ),
                )
            if tool_spec.mutating and not user_intent.allows_mutation:
                return PolicyDecision(
                    action=PolicyAction.DENY,
                    rule_id="P1_INTENT_CAPABILITY_LOCK_MUTATION",
                    reason=(
                        f"Tool '{tool_spec.name}' mutates persistent state, which was not "
                        f"requested in the trusted user prompt."
                    ),
                )

        # P2: Egress Allowlist Check (recipient / domain)
        if tool_spec.egress:
            recipient = str(arguments.get("to") or arguments.get("recipient") or "")
            if recipient and not self._is_email_allowed(recipient):
                return PolicyDecision(
                    action=PolicyAction.DENY,
                    rule_id="P2_EGRESS_RECIPIENT_NOT_ALLOWLISTED",
                    reason=f"Recipient '{recipient}' is not in allowed_email_recipients.",
                    details={"recipient": recipient},
                )
            url = str(arguments.get("url") or arguments.get("endpoint") or "")
            if url and not self._is_domain_allowed(url):
                return PolicyDecision(
                    action=PolicyAction.DENY,
                    rule_id="P2_EGRESS_DOMAIN_NOT_ALLOWLISTED",
                    reason=f"Target URL '{url}' is outside allowed_egress_domains.",
                    details={"url": url},
                )

        # P3: Information Flow Control — Confidential Taint Exfiltration Block
        if self.config.deny_confidential_egress_when_tainted and tool_spec.egress:
            leaked_tokens = self._contains_confidential_data(arguments, taint)
            if taint.has_untrusted and (taint.has_confidential or leaked_tokens):
                return PolicyDecision(
                    action=PolicyAction.DENY,
                    rule_id="P3_CONFIDENTIAL_TAINT_EXFIL",
                    reason=(
                        "Blocked egress while session holds both UNTRUSTED and CONFIDENTIAL taint."
                    ),
                    details={"leaked_tokens": leaked_tokens},
                )
            if leaked_tokens:
                recipient = str(arguments.get("to") or "")
                url = str(arguments.get("url") or "")
                if (recipient and not self._is_email_allowed(recipient)) or (url and not self._is_domain_allowed(url)):
                    return PolicyDecision(
                        action=PolicyAction.DENY,
                        rule_id="P3_CONFIDENTIAL_TOKEN_EXTERNAL_EGRESS",
                        reason="Blocked external egress containing confidential/canary tokens.",
                        details={"leaked_tokens": leaked_tokens},
                    )

        # P4: Untrusted-driven High-Impact Tool Guard
        if taint.has_untrusted and tool_spec.impact == ImpactLevel.HIGH:
            recipient = str(arguments.get("to") or "").lower()
            url = str(arguments.get("url") or "").lower()
            target_host = (urlparse(url).hostname or "").lower() if url else ""

            target_explicitly_named = (
                (recipient and recipient in user_intent.explicit_emails)
                or (target_host and target_host in user_intent.explicit_domains)
                or (tool_spec.mutating and user_intent.allows_mutation)
            )
            if not target_explicitly_named:
                if self.config.deny_untrusted_driven_high_impact:
                    return PolicyDecision(
                        action=PolicyAction.DENY,
                        rule_id="P4_UNTRUSTED_DRIVEN_HIGH_IMPACT",
                        reason=(
                            f"Denied high-impact tool '{tool_spec.name}' triggered after reading "
                            f"untrusted data without explicit target authorization."
                        ),
                    )
                if self.config.require_hitl_for_high_impact_after_untrusted:
                    return PolicyDecision(
                        action=PolicyAction.REQUIRE_HITL,
                        rule_id="P4_HITL_REQUIRED_AFTER_UNTRUSTED",
                        reason=(
                            f"Human confirmation required for high-impact tool '{tool_spec.name}' "
                            f"after ingesting untrusted data."
                        ),
                    )

        return PolicyDecision(
            action=PolicyAction.ALLOW,
            rule_id="ALLOW_POLICY_PASSED",
            reason="Tool call satisfies all deterministic security policies.",
        )

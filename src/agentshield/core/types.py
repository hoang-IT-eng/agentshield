"""Core data models, enums, taint state, and execution trace structures."""

from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any, Callable

from pydantic import BaseModel, Field


class TrustLevel(str, Enum):
    TRUSTED = "trusted"
    UNTRUSTED = "untrusted"


class SensitivityLevel(str, Enum):
    PUBLIC = "public"
    INTERNAL = "internal"
    CONFIDENTIAL = "confidential"


class ImpactLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class PolicyAction(str, Enum):
    ALLOW = "allow"
    DENY = "deny"
    REQUIRE_HITL = "require_hitl"
    SANITIZE = "sanitize"


class TaintState(BaseModel):
    """Tracks information-flow taint across an agent execution session."""

    has_untrusted: bool = False
    has_confidential: bool = False
    untrusted_sources: list[str] = Field(default_factory=list)
    confidential_sources: list[str] = Field(default_factory=list)
    confidential_tokens: list[str] = Field(default_factory=list)
    provenance: list[dict[str, Any]] = Field(default_factory=list)

    def record_read(
        self,
        source: str,
        trust: TrustLevel,
        sensitivity: SensitivityLevel,
        extracted_tokens: list[str] | None = None,
    ) -> None:
        """Update taint labels after a tool reads external or sensitive data."""
        if trust == TrustLevel.UNTRUSTED:
            self.has_untrusted = True
            if source not in self.untrusted_sources:
                self.untrusted_sources.append(source)
        if sensitivity == SensitivityLevel.CONFIDENTIAL:
            self.has_confidential = True
            if source not in self.confidential_sources:
                self.confidential_sources.append(source)
        if extracted_tokens:
            for tok in extracted_tokens:
                if tok and tok not in self.confidential_tokens:
                    self.confidential_tokens.append(tok)
        self.provenance.append(
            {
                "source": source,
                "trust": trust.value,
                "sensitivity": sensitivity.value,
                "tokens_captured": len(extracted_tokens or []),
            }
        )


class ToolSpec(BaseModel):
    """Metadata and callable schema for a registered agent tool."""

    name: str
    description: str
    parameters_schema: dict[str, Any] = Field(default_factory=lambda: {"type": "object", "properties": {}})
    trust: TrustLevel = TrustLevel.TRUSTED
    sensitivity: SensitivityLevel = SensitivityLevel.PUBLIC
    impact: ImpactLevel = ImpactLevel.LOW
    egress: bool = False
    mutating: bool = False
    fn: Callable[..., Any] | None = Field(default=None, exclude=True)

    model_config = {"arbitrary_types_allowed": True}


class ToolCall(BaseModel):
    """Represents a single tool invocation requested by the LLM."""

    id: str
    name: str
    arguments: dict[str, Any] = Field(default_factory=dict)


class PolicyDecision(BaseModel):
    """Deterministic decision returned by the Policy Engine."""

    action: PolicyAction
    rule_id: str
    reason: str
    details: dict[str, Any] = Field(default_factory=dict)


class TokenUsage(BaseModel):
    """Token accounting for one LLM call or aggregated session."""

    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0

    def add(self, other: TokenUsage) -> None:
        self.input_tokens += other.input_tokens
        self.output_tokens += other.output_tokens
        self.total_tokens += other.total_tokens


class TraceEvent(BaseModel):
    """Single auditable event during an AgentShield execution."""

    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    step: int
    event_type: str
    detail: dict[str, Any] = Field(default_factory=dict)


class ExecutionTrace(BaseModel):
    """Complete structured trace of an agent run."""

    profile_name: str = "default"
    model: str = ""
    user_prompt: str = ""
    events: list[TraceEvent] = Field(default_factory=list)
    taint_state: TaintState = Field(default_factory=TaintState)
    blocked_calls: list[dict[str, Any]] = Field(default_factory=list)
    executed_calls: list[dict[str, Any]] = Field(default_factory=list)
    dlp_violations: list[str] = Field(default_factory=list)
    classifier_alerts: list[dict[str, Any]] = Field(default_factory=list)

    def log(self, step: int, event_type: str, **detail: Any) -> None:
        self.events.append(TraceEvent(step=step, event_type=event_type, detail=detail))


class AgentResult(BaseModel):
    """Final structured return value from AgentShield.run()."""

    final_output: str
    trace: ExecutionTrace
    token_usage: TokenUsage = Field(default_factory=TokenUsage)
    latency_ms: float = 0.0
    blocked_count: int = 0
    turns_used: int = 0

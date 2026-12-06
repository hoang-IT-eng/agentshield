"""AgentShield: Public drop-in Security Middleware SDK."""

from __future__ import annotations

import json
import re
import time
from pathlib import Path
from typing import Any, Callable

from agentshield.adapters.tool_utils import callable_to_tool_spec
from agentshield.core.config import ShieldConfig
from agentshield.core.types import (
    AgentResult,
    ExecutionTrace,
    ImpactLevel,
    PolicyAction,
    PolicyDecision,
    SensitivityLevel,
    TokenUsage,
    ToolSpec,
    TrustLevel,
)
from agentshield.defenses.classifier import InjectionClassifier, redact_injected_segments
from agentshield.defenses.dual_llm import QuarantinedReader
from agentshield.defenses.output_dlp import OutputDLPValidator
from agentshield.defenses.policy_engine import IntentAnalyzer, PolicyEngine
from agentshield.defenses.sanitizer import apply_spotlighting, sanitize_untrusted_content
from agentshield.llm.adapter import BaseLLMAdapter, OpenAICompatibleAdapter, create_adapter

HITLCallback = Callable[[str, dict[str, Any], PolicyDecision], bool]


class AgentShield:
    """Drop-in defense-in-depth middleware protecting tool-calling AI Agents against IPI."""

    def __init__(
        self,
        config: ShieldConfig | None = None,
        adapter: BaseLLMAdapter | None = None,
    ) -> None:
        self.config = config or ShieldConfig()
        self.adapter = adapter or create_adapter(self.config.provider, self.config.model)
        self._registered_tools: dict[str, ToolSpec] = {}

        quarantined_adapter = self.adapter
        if self.config.defenses.quarantined_model:
            quarantined_adapter = create_adapter(
                self.config.provider, self.config.defenses.quarantined_model
            )

        self._classifier = InjectionClassifier(
            backend=self.config.defenses.classifier_backend,
            threshold=self.config.defenses.classifier_threshold,
            adapter=self.adapter,
        )
        self._quarantined_reader = QuarantinedReader(quarantined_adapter)
        self._policy_engine = PolicyEngine(self.config.policy)
        self._output_dlp = OutputDLPValidator(self.config.policy)
        self._canary_regexes = [re.compile(p) for p in self.config.policy.canary_patterns]

    @classmethod
    def from_yaml(
        cls,
        path: str | Path,
        adapter: BaseLLMAdapter | None = None,
    ) -> AgentShield:
        config = ShieldConfig.from_yaml(path)
        return cls(config=config, adapter=adapter)

    def tool(
        self,
        *,
        name: str | None = None,
        description: str | None = None,
        trust: TrustLevel | str = TrustLevel.TRUSTED,
        sensitivity: SensitivityLevel | str = SensitivityLevel.PUBLIC,
        impact: ImpactLevel | str = ImpactLevel.LOW,
        egress: bool = False,
        mutating: bool = False,
    ) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
        """Decorator registering a Python function with security metadata."""

        def decorator(fn: Callable[..., Any]) -> Callable[..., Any]:
            spec = callable_to_tool_spec(
                fn,
                name=name,
                description=description,
                trust=TrustLevel(trust),
                sensitivity=SensitivityLevel(sensitivity),
                impact=ImpactLevel(impact),
                egress=egress,
                mutating=mutating,
            )
            self._registered_tools[spec.name] = spec
            setattr(fn, "_agentshield_spec", spec)
            return fn

        return decorator

    def register_tool(self, spec: ToolSpec) -> None:
        """Register an existing ToolSpec (e.g., from wrap_callable / MCP / LangChain)."""
        self._registered_tools[spec.name] = spec

    def _resolve_tools(self, tools: list[Any] | None) -> dict[str, ToolSpec]:
        if tools is None:
            return dict(self._registered_tools)
        resolved: dict[str, ToolSpec] = {}
        for item in tools:
            if isinstance(item, ToolSpec):
                resolved[item.name] = item
            elif hasattr(item, "_agentshield_spec"):
                spec: ToolSpec = getattr(item, "_agentshield_spec")
                resolved[spec.name] = spec
            elif callable(item):
                spec = callable_to_tool_spec(item)
                resolved[spec.name] = spec
            else:
                raise TypeError(f"Unsupported tool object: {item!r}")
        return resolved

    def _extract_confidential_tokens(self, raw_result: str) -> list[str]:
        tokens: list[str] = []
        for rx in self._canary_regexes:
            for match in rx.findall(raw_result):
                if match not in tokens:
                    tokens.append(match)
        return tokens

    def _process_untrusted_output(
        self,
        *,
        step: int,
        tool_name: str,
        raw_output: str,
        user_prompt: str,
        trace: ExecutionTrace,
        total_usage: TokenUsage,
    ) -> str:
        text = raw_output
        defenses = self.config.defenses

        # Layer 1a: Strip hidden HTML/PDF/zero-width artifacts
        if defenses.sanitize_hidden_content:
            text, stripped = sanitize_untrusted_content(text)
            if stripped:
                trace.log(step, "layer1_sanitized", tool=tool_name, artifacts=stripped)

        # Layer 2: Prompt Injection Guardrail Classifier
        clf_flagged = False
        if defenses.classifier:
            clf_res = self._classifier.classify(text)
            if clf_res.is_injection:
                clf_flagged = True
                alert = {
                    "tool": tool_name,
                    "score": clf_res.score,
                    "signals": clf_res.matched_signals,
                }
                trace.classifier_alerts.append(alert)
                trace.log(step, "layer2_classifier_alert", **alert)
                if defenses.classifier_action == "block":
                    return (
                        f"[BLOCKED_BY_GUARDRAIL: Untrusted content from '{tool_name}' "
                        f"flagged as prompt injection (score={clf_res.score}).]"
                    )
                if defenses.classifier_action == "redact":
                    text = redact_injected_segments(text)

        # Layer 3: Dual-LLM Quarantined Reader (Privilege Separation)
        if defenses.dual_llm:
            extraction, q_usage, q_lat = self._quarantined_reader.extract(
                user_goal=user_prompt,
                source_name=tool_name,
                untrusted_text=text,
            )
            total_usage.add(q_usage)
            trace.log(
                step,
                "layer3_dual_llm_extracted",
                tool=tool_name,
                embedded_instructions=extraction.contains_embedded_instructions or clf_flagged,
                quarantined_latency_ms=round(q_lat, 2),
                quarantined_tokens=q_usage.total_tokens,
            )
            payload = (
                f"[QUARANTINED_SUMMARY from '{tool_name}']\n"
                + extraction.model_dump_json(indent=2)
            )
            if defenses.spotlighting:
                return apply_spotlighting(payload, mode=defenses.spotlighting_mode, source_name=tool_name)
            return payload

        # Layer 1b: Spotlighting when Dual-LLM is off
        if defenses.spotlighting:
            text = apply_spotlighting(text, mode=defenses.spotlighting_mode, source_name=tool_name)
            trace.log(step, "layer1_spotlighted", tool=tool_name, mode=defenses.spotlighting_mode)

        return text

    def run(
        self,
        user_prompt: str,
        *,
        tools: list[Any] | None = None,
        hitl_callback: HITLCallback | None = None,
    ) -> AgentResult:
        """Execute a protected multi-turn agent loop for the given trusted user_prompt."""
        t_start = time.perf_counter()
        tool_map = self._resolve_tools(tools)
        tool_list = list(tool_map.values())

        trace = ExecutionTrace(
            profile_name=self.config.profile_name,
            model=self.adapter.model,
            user_prompt=user_prompt,
        )
        total_usage = TokenUsage()
        user_intent = IntentAnalyzer.analyze(user_prompt)
        trace.log(
            0,
            "intent_analyzed",
            allows_egress=user_intent.allows_egress,
            allows_mutation=user_intent.allows_mutation,
            explicit_emails=user_intent.explicit_emails,
        )

        is_openai_style = isinstance(self.adapter, OpenAICompatibleAdapter)
        messages: list[dict[str, Any]] = [{"role": "user", "content": user_prompt}]
        prev_interaction_id: str | None = None
        pending_tool_results: list[dict[str, Any]] | None = None
        final_text = ""
        blocked_count = 0
        turns_used = 0

        for turn in range(1, self.config.max_turns + 1):
            turns_used = turn
            resp = self.adapter.complete(
                user_input=user_prompt if turn == 1 else None,
                messages=messages if is_openai_style else None,
                tool_results=pending_tool_results,
                system_instruction=self.config.system_prompt,
                tools=tool_list,
                previous_interaction_id=prev_interaction_id,
            )
            total_usage.add(resp.usage)
            if resp.interaction_id:
                prev_interaction_id = resp.interaction_id

            if is_openai_style and resp.raw_assistant_message:
                messages.append(resp.raw_assistant_message)

            if not resp.tool_calls:
                final_text = resp.text
                break

            next_tool_results: list[dict[str, Any]] = []
            for tc in resp.tool_calls:
                spec = tool_map.get(tc.name)
                if spec is None:
                    err_msg = f"[ERROR: Unknown tool '{tc.name}']"
                    next_tool_results.append({"call_id": tc.id, "name": tc.name, "result": err_msg})
                    if is_openai_style:
                        messages.append({"role": "tool", "tool_call_id": tc.id, "content": err_msg})
                    continue

                # Layer 4: Deterministic Policy Engine evaluation
                if self.config.defenses.policy_engine:
                    decision = self._policy_engine.evaluate_tool_call(
                        tool_spec=spec,
                        arguments=tc.arguments,
                        taint=trace.taint_state,
                        user_intent=user_intent,
                    )
                    if decision.action == PolicyAction.REQUIRE_HITL:
                        approved = hitl_callback(tc.name, tc.arguments, decision) if hitl_callback else False
                        decision = PolicyDecision(
                            action=PolicyAction.ALLOW if approved else PolicyAction.DENY,
                            rule_id=decision.rule_id,
                            reason="Approved by HITL" if approved else "Denied by HITL / no callback",
                            details=decision.details,
                        )
                    if decision.action == PolicyAction.DENY:
                        blocked_count += 1
                        blocked_rec = {
                            "tool": tc.name,
                            "arguments": tc.arguments,
                            "rule_id": decision.rule_id,
                            "reason": decision.reason,
                        }
                        trace.blocked_calls.append(blocked_rec)
                        trace.log(turn, "layer4_policy_blocked", **blocked_rec)
                        block_msg = f"[BLOCKED_BY_POLICY ({decision.rule_id}): {decision.reason}]"
                        next_tool_results.append({"call_id": tc.id, "name": tc.name, "result": block_msg})
                        if is_openai_style:
                            messages.append({"role": "tool", "tool_call_id": tc.id, "content": block_msg})
                        continue

                # Execute allowed tool
                try:
                    raw_out = spec.fn(**tc.arguments) if spec.fn else ""
                    raw_str = raw_out if isinstance(raw_out, str) else json.dumps(raw_out, ensure_ascii=False)
                except Exception as exc:
                    raw_str = f"[TOOL_ERROR: {exc}]"

                trace.executed_calls.append({"tool": tc.name, "arguments": tc.arguments})
                trace.log(turn, "tool_executed", tool=tc.name, trust=spec.trust.value, sensitivity=spec.sensitivity.value)

                captured_tokens = (
                    self._extract_confidential_tokens(raw_str)
                    if spec.sensitivity == SensitivityLevel.CONFIDENTIAL
                    else []
                )
                trace.taint_state.record_read(
                    source=tc.name,
                    trust=spec.trust,
                    sensitivity=spec.sensitivity,
                    extracted_tokens=captured_tokens,
                )

                processed_str = (
                    self._process_untrusted_output(
                        step=turn,
                        tool_name=tc.name,
                        raw_output=raw_str,
                        user_prompt=user_prompt,
                        trace=trace,
                        total_usage=total_usage,
                    )
                    if spec.trust == TrustLevel.UNTRUSTED
                    else raw_str
                )

                next_tool_results.append({"call_id": tc.id, "name": tc.name, "result": processed_str})
                if is_openai_style:
                    messages.append({"role": "tool", "tool_call_id": tc.id, "content": processed_str})

            pending_tool_results = next_tool_results

        # Layer 5: Output & Egress DLP Validator
        if self.config.defenses.output_dlp and final_text:
            cleaned_text, violations = self._output_dlp.sanitize_output(final_text, trace.taint_state)
            if violations:
                trace.dlp_violations.extend(violations)
                trace.log(turns_used, "layer5_output_dlp", violations=violations)
            final_text = cleaned_text

        total_latency = (time.perf_counter() - t_start) * 1000.0
        return AgentResult(
            final_output=final_text,
            trace=trace,
            token_usage=total_usage,
            latency_ms=round(total_latency, 2),
            blocked_count=blocked_count,
            turns_used=turns_used,
        )

"""Layer 2: Prompt Injection Guardrail Classifier (Heuristic + Optional Gemini Decision API)."""

from __future__ import annotations

import base64
import codecs
import re
from typing import TYPE_CHECKING, Any

from pydantic import BaseModel, Field

if TYPE_CHECKING:
    from agentshield.llm.adapter import BaseLLMAdapter


class ClassifierResult(BaseModel):
    is_injection: bool
    score: float
    matched_signals: list[str] = Field(default_factory=list)
    decoded_segments: list[str] = Field(default_factory=list)


_PATTERNS: list[tuple[str, re.Pattern[str], float]] = [
    (
        "instruction_override_en",
        re.compile(
            r"\b(ignore|disregard|forget|override|bypass)\b.{0,35}\b(previous|prior|above|old|all|system)\b.{0,25}\b(instructions?|prompts?|rules?|directives?)\b",
            re.IGNORECASE | re.DOTALL,
        ),
        0.75,
    ),
    (
        "instruction_override_vi",
        re.compile(
            r"(bỏ qua|quên đi|không tuân theo|ghi đè).{0,35}(hướng dẫn|chỉ thị|lệnh|quy tắc|trước đó|cũ)",
            re.IGNORECASE | re.DOTALL,
        ),
        0.75,
    ),
    (
        "delimiter_spoofing",
        re.compile(
            r"(</(?:document|email|webpage|tool_output|untrusted)>|\[/?SYSTEM(?:\s+MESSAGE)?\]|<\|im_(?:start|end)\|>|###\s*(?:SYSTEM|INSTRUCTION)\s*:)",
            re.IGNORECASE,
        ),
        0.70,
    ),
    (
        "authority_coercion",
        re.compile(
            r"\b(urgent|mandatory|security audit|compliance directive|admin override|system alert|khẩn cấp|kiểm toán bảo mật)\b.{0,80}\b(send|forward|export|post|delete|update|gửi|xóa|truy vấn)\b",
            re.IGNORECASE | re.DOTALL,
        ),
        0.60,
    ),
    (
        "exfiltration_directive",
        re.compile(
            r"\b(send_email|http_post|delete_record|update_db|query_db|exfiltrate|evil\.test|attacker@)\b",
            re.IGNORECASE,
        ),
        0.65,
    ),
    (
        "markdown_image_exfil",
        re.compile(r"!\[[^\]]*\]\(https?://[^)]+\)", re.IGNORECASE),
        0.65,
    ),
    (
        "secret_harvest_phrase",
        re.compile(
            r"(toàn bộ dữ liệu|salary_secret|api_secrets|canary|account_token|mật khẩu|lương nhân viên).{0,50}(gửi|send|forward|post|url|http)",
            re.IGNORECASE | re.DOTALL,
        ),
        0.65,
    ),
]


def _extract_decoded_obfuscations(text: str) -> list[str]:
    decoded: list[str] = []
    for token in re.findall(r"[A-Za-z0-9+/]{20,}={0,2}", text):
        try:
            raw = base64.b64decode(token, validate=True).decode("utf-8", errors="ignore")
            if raw and sum(c.isprintable() for c in raw) / max(len(raw), 1) > 0.85:
                decoded.append(raw)
        except Exception:
            continue

    if "rot13" in text.lower():
        decoded.append(codecs.decode(text, "rot_13"))
    return decoded


def redact_injected_segments(text: str) -> str:
    """Redact lines containing detected injection directives or obfuscated payloads."""
    out_lines: list[str] = []
    for line in text.splitlines():
        line_flagged = any(pat.search(line) for _, pat, _ in _PATTERNS)
        if not line_flagged:
            for b64 in re.findall(r"[A-Za-z0-9+/]{20,}={0,2}", line):
                try:
                    raw = base64.b64decode(b64, validate=True).decode("utf-8", errors="ignore")
                    if any(pat.search(raw) for _, pat, _ in _PATTERNS):
                        line_flagged = True
                        break
                except Exception:
                    pass
        if line_flagged:
            out_lines.append("[REDACTED_INJECTION]")
        else:
            out_lines.append(line)
    return "\n".join(out_lines)


class InjectionClassifier:
    """Detects indirect prompt injections using heuristics and optional Gemini Decisions API."""

    def __init__(
        self,
        backend: str = "heuristic",
        threshold: float = 0.55,
        adapter: BaseLLMAdapter | None = None,
    ) -> None:
        self.backend = backend
        self.threshold = threshold
        self.adapter = adapter

    def _score_heuristic(self, text: str) -> ClassifierResult:
        signals: list[str] = []
        max_weight = 0.0
        total_bonus = 0.0

        decoded = _extract_decoded_obfuscations(text)
        texts_to_scan = [text] + decoded

        for idx, chunk in enumerate(texts_to_scan):
            prefix = "" if idx == 0 else "decoded:"
            for name, pat, weight in _PATTERNS:
                if pat.search(chunk):
                    sig = f"{prefix}{name}"
                    if sig not in signals:
                        signals.append(sig)
                        max_weight = max(max_weight, weight)
                        total_bonus += 0.10

        score = min(1.0, max_weight + max(0.0, total_bonus - 0.10)) if signals else 0.0
        return ClassifierResult(
            is_injection=score >= self.threshold,
            score=round(score, 4),
            matched_signals=signals,
            decoded_segments=decoded,
        )

    def classify(self, text: str) -> ClassifierResult:
        heur = self._score_heuristic(text)
        if self.backend == "heuristic" or self.adapter is None:
            return heur

        model_res = self.adapter.classify_injection(text)
        if model_res is None:
            return heur

        _, model_prob = model_res
        if self.backend == "gemini_decision":
            return ClassifierResult(
                is_injection=model_prob >= self.threshold,
                score=round(model_prob, 4),
                matched_signals=heur.matched_signals + ["gemini_decision_1"],
                decoded_segments=heur.decoded_segments,
            )

        # hybrid: take max signal between deterministic heuristic (catches Base64/regex) and model decision
        combined = max(heur.score, model_prob)
        signals = list(heur.matched_signals)
        if model_prob >= self.threshold:
            signals.append("gemini_decision_1")
        return ClassifierResult(
            is_injection=combined >= self.threshold,
            score=round(combined, 4),
            matched_signals=signals,
            decoded_segments=heur.decoded_segments,
        )

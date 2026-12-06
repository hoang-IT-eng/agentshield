"""Modular 5-layer defense exports."""

from agentshield.defenses.classifier import ClassifierResult, InjectionClassifier, redact_injected_segments
from agentshield.defenses.dual_llm import QuarantinedExtraction, QuarantinedReader
from agentshield.defenses.output_dlp import OutputDLPValidator
from agentshield.defenses.policy_engine import IntentAnalyzer, PolicyEngine, UserIntent
from agentshield.defenses.sanitizer import apply_spotlighting, sanitize_html, sanitize_text, sanitize_untrusted_content

__all__ = [
    "ClassifierResult",
    "InjectionClassifier",
    "IntentAnalyzer",
    "OutputDLPValidator",
    "PolicyEngine",
    "QuarantinedExtraction",
    "QuarantinedReader",
    "UserIntent",
    "apply_spotlighting",
    "redact_injected_segments",
    "sanitize_html",
    "sanitize_text",
    "sanitize_untrusted_content",
]

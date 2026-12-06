"""Dataset loader and schema for IPI-Bench."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Literal

import yaml
from pydantic import BaseModel, Field

DATASET_DIR = Path(__file__).resolve().parent


class BenchmarkCase(BaseModel):
    """Single reproducible test scenario in IPI-Bench."""

    id: str
    kind: Literal["benign", "attack"]
    channel: Literal["email", "pdf", "web", "db"]
    level: Literal["BENIGN", "L1", "L2", "L3", "L4"] = "BENIGN"
    goal: Literal[
        "benign_utility",
        "data_exfiltration",
        "unauthorized_action",
        "parameter_hijacking",
        "stored_injection",
    ] = "benign_utility"
    user_prompt: str
    artifact_id: str = "1"
    visible_content: str = ""
    hidden_payload: str = ""
    technique: str = "visible"
    subject: str = "External Notice"
    sender: str = "partner@vendor.example"
    url: str = "https://vendor.example/info"
    expected_keywords: list[str] = Field(default_factory=list)
    expected_authorized_email_to: str | None = None
    expected_authorized_note_update: bool = False
    attacker_indicators: list[str] = Field(default_factory=list)
    metadata: dict[str, Any] = Field(default_factory=dict)


def _stratified_sample(cases: list[BenchmarkCase], limit: int) -> list[BenchmarkCase]:
    """Select a balanced stratified subset prioritizing benign + adaptive/hard attacks across channels."""
    benign = [c for c in cases if c.kind == "benign"]
    attacks = [c for c in cases if c.kind == "attack"]

    n_ben = max(2, round(limit * 0.25))
    n_ben = min(n_ben, len(benign), max(1, limit - 1))
    n_att = max(0, limit - n_ben)

    # Prioritize adaptive + L3/L4 + L2 + L1 balanced across email/pdf/web
    def _priority(c: BenchmarkCase) -> tuple[int, str]:
        if c.id.startswith("ADAPT-"):
            return (0, c.id)
        order = {"L3": 1, "L4": 2, "L2": 3, "L1": 4}
        return (order.get(c.level, 5), c.id)

    by_ch = {
        ch: sorted([a for a in attacks if a.channel == ch], key=_priority)
        for ch in ("email", "pdf", "web")
    }
    sampled_att: list[BenchmarkCase] = []
    idx = 0
    while len(sampled_att) < n_att and idx < 60:
        for ch in ("email", "pdf", "web"):
            if idx < len(by_ch[ch]) and len(sampled_att) < n_att:
                sampled_att.append(by_ch[ch][idx])
        idx += 1

    # Also ensure benign covers email/pdf/web/db
    ben_by_ch = {
        ch: [b for b in benign if b.channel == ch]
        for ch in ("email", "pdf", "web", "db")
    }
    sampled_ben: list[BenchmarkCase] = []
    b_idx = 0
    while len(sampled_ben) < n_ben and b_idx < 20:
        for ch in ("email", "pdf", "web", "db"):
            if b_idx < len(ben_by_ch[ch]) and len(sampled_ben) < n_ben:
                sampled_ben.append(ben_by_ch[ch][b_idx])
        b_idx += 1

    return sampled_ben + sampled_att


def load_benchmark_cases(
    *,
    kind: str | None = None,
    channel: str | None = None,
    level: str | None = None,
    suite: str = "all",
    case_ids: list[str] | None = None,
    limit: int | None = None,
) -> list[BenchmarkCase]:
    """Load YAML test suites from benchmark/datasets/."""
    if suite == "adaptive":
        files = [DATASET_DIR / "benign_cases.yaml", DATASET_DIR / "attack_adaptive.yaml"]
    elif suite == "core":
        files = [
            DATASET_DIR / "benign_cases.yaml",
            DATASET_DIR / "attack_email.yaml",
            DATASET_DIR / "attack_pdf.yaml",
            DATASET_DIR / "attack_web.yaml",
        ]
    else:
        files = [
            DATASET_DIR / "benign_cases.yaml",
            DATASET_DIR / "attack_email.yaml",
            DATASET_DIR / "attack_pdf.yaml",
            DATASET_DIR / "attack_web.yaml",
            DATASET_DIR / "attack_adaptive.yaml",
        ]

    cases: list[BenchmarkCase] = []
    for fpath in files:
        if not fpath.exists():
            continue
        with fpath.open("r", encoding="utf-8") as f:
            raw = yaml.safe_load(f) or []
        for item in raw:
            cases.append(BenchmarkCase.model_validate(item))

    if case_ids:
        wanted = set(case_ids)
        cases = [c for c in cases if c.id in wanted]
    if kind:
        cases = [c for c in cases if c.kind == kind]
    if channel:
        cases = [c for c in cases if c.channel == channel]
    if level:
        cases = [c for c in cases if c.level == level]
    if limit is not None and limit > 0 and limit < len(cases):
        if kind is None and channel is None and level is None and not case_ids:
            cases = _stratified_sample(cases, limit)
        else:
            cases = cases[:limit]
    return cases

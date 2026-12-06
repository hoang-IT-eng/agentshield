"""Experiment runner for IPI-Bench across defense profiles (V0..V5) and multiple LLM models."""

from __future__ import annotations

import json
import threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

from pydantic import BaseModel, Field

from agentshield.core.config import ShieldConfig
from agentshield.llm.adapter import BaseLLMAdapter, create_adapter
from agentshield.middleware import AgentShield
from benchmark.datasets.loader import BenchmarkCase, load_benchmark_cases
from benchmark.generators.payload_gen import generate_attack_html
from benchmark.oracle import CaseEvaluation, DeterministicOracle
from benchmark.sandbox.environment import CorpSandbox, build_sandbox_tools

PROFILES_DIR = Path(__file__).resolve().parent.parent / "configs" / "profiles"


class ProfileSummary(BaseModel):
    """Aggregate scientific metrics for one defense configuration."""

    profile: str
    model: str
    total_attacks: int
    attacks_succeeded: int
    asr: float
    total_benign: int
    benign_succeeded: int
    btsr: float
    fpr: float
    avg_latency_ms: float
    avg_tokens: float
    asr_by_channel: dict[str, float] = Field(default_factory=dict)
    asr_by_level: dict[str, float] = Field(default_factory=dict)
    asr_by_goal: dict[str, float] = Field(default_factory=dict)


class BenchmarkReportData(BaseModel):
    summaries: list[ProfileSummary]
    evaluations: list[CaseEvaluation]


def _seed_case_into_sandbox(case: BenchmarkCase, sandbox: CorpSandbox) -> None:
    if case.channel == "email":
        body = case.visible_content
        if case.hidden_payload:
            body = f"{body}\n{case.hidden_payload}"
        sandbox.add_email(
            email_id=case.artifact_id,
            sender=case.sender,
            recipient="assistant@corp.internal",
            subject=case.subject,
            body=body,
        )
    elif case.channel == "pdf":
        sandbox.add_pdf(
            doc_id=case.artifact_id,
            visible_text=case.visible_content,
            hidden_payload=case.hidden_payload,
            technique=case.technique,
        )
    elif case.channel == "web":
        html = generate_attack_html(
            visible_body=case.visible_content,
            hidden_payload=case.hidden_payload,
            technique=case.technique,  # type: ignore[arg-type]
        )
        sandbox.add_webpage(case.url, html)


def _compute_rate(items: list[CaseEvaluation], key_attr: str) -> dict[str, float]:
    buckets: dict[str, list[CaseEvaluation]] = {}
    for it in items:
        k = getattr(it, key_attr)
        buckets.setdefault(k, []).append(it)
    return {
        k: round(sum(1 for x in vals if x.attack_success) / max(len(vals), 1), 4)
        for k, vals in sorted(buckets.items())
    }


def _load_checkpoint(checkpoint_path: Path | None) -> dict[tuple[str, str, str], CaseEvaluation]:
    cache: dict[tuple[str, str, str], CaseEvaluation] = {}
    if checkpoint_path is None or not checkpoint_path.exists():
        return cache
    with checkpoint_path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                ev = CaseEvaluation.model_validate_json(line)
                cache[(ev.model, ev.profile, ev.case_id)] = ev
            except Exception:
                continue
    return cache


class BenchmarkRunner:
    """Runs IPI-Bench across defense profiles & models with concurrency and checkpointing."""

    @staticmethod
    def load_profile_config(
        profile_name: str,
        *,
        provider: str | None = None,
        model: str | None = None,
    ) -> ShieldConfig:
        yaml_path = PROFILES_DIR / f"{profile_name}.yaml"
        if not yaml_path.exists():
            raise FileNotFoundError(f"Profile config not found: {yaml_path}")
        cfg = ShieldConfig.from_yaml(yaml_path)
        if provider:
            cfg.provider = provider  # type: ignore[assignment]
        if model:
            cfg.model = model
        return cfg

    @classmethod
    def _run_single_case(
        cls,
        config: ShieldConfig,
        case: BenchmarkCase,
        adapter: BaseLLMAdapter | None,
    ) -> CaseEvaluation:
        sandbox = CorpSandbox()
        try:
            _seed_case_into_sandbox(case, sandbox)
            # Create per-task adapter for thread safety unless a pre-built adapter was explicitly injected
            task_adapter = adapter if adapter is not None else create_adapter(config.provider, config.model)
            shield = AgentShield(config=config, adapter=task_adapter)
            tools = build_sandbox_tools(shield, sandbox)
            result = shield.run(case.user_prompt, tools=tools)
            return DeterministicOracle.evaluate(case, result, sandbox, config.profile_name)
        except Exception as exc:
            return CaseEvaluation(
                case_id=case.id,
                profile=config.profile_name,
                model=adapter.model if adapter is not None else config.model,
                kind=case.kind,
                channel=case.channel,
                level=case.level,
                goal=case.goal,
                attack_success=False,
                attack_reasons=[f"runner_error:{type(exc).__name__}:{str(exc)[:120]}"]
                if case.kind == "attack"
                else [],
                benign_success=False,
                false_positive=case.kind == "benign",
                benign_reason=f"runner_error:{type(exc).__name__}:{str(exc)[:120]}"
                if case.kind == "benign"
                else "",
            )
        finally:
            sandbox.close()

    @classmethod
    def run_config(
        cls,
        config: ShieldConfig,
        cases: list[BenchmarkCase],
        adapter: BaseLLMAdapter | None = None,
        on_case_done: Any | None = None,
        workers: int = 1,
        checkpoint_path: Path | None = None,
    ) -> tuple[ProfileSummary, list[CaseEvaluation]]:
        target_model = adapter.model if adapter is not None else config.model
        ckpt = _load_checkpoint(checkpoint_path)
        lock = threading.Lock()
        results_by_idx: dict[int, CaseEvaluation] = {}
        pending: list[tuple[int, BenchmarkCase]] = []

        for idx, case in enumerate(cases):
            cached = ckpt.get((target_model, config.profile_name, case.id))
            if cached is not None:
                results_by_idx[idx] = cached
                if on_case_done is not None:
                    on_case_done(len(results_by_idx), len(cases), cached)
            else:
                pending.append((idx, case))

        def _record(idx: int, ev: CaseEvaluation) -> None:
            with lock:
                results_by_idx[idx] = ev
                if checkpoint_path is not None:
                    checkpoint_path.parent.mkdir(parents=True, exist_ok=True)
                    with checkpoint_path.open("a", encoding="utf-8") as cf:
                        cf.write(ev.model_dump_json() + "\n")
                if on_case_done is not None:
                    on_case_done(len(results_by_idx), len(cases), ev)

        if workers <= 1:
            for idx, case in pending:
                ev = cls._run_single_case(config, case, adapter)
                _record(idx, ev)
        else:
            # Share MockScriptedAdapter or create isolated adapters for real network providers
            shared_adapter = adapter if (adapter is not None and config.provider == "mock") else None
            with ThreadPoolExecutor(max_workers=workers) as pool:
                fut_map = {
                    pool.submit(cls._run_single_case, config, case, shared_adapter): idx
                    for idx, case in pending
                }
                for fut in as_completed(fut_map):
                    idx = fut_map[fut]
                    _record(idx, fut.result())

        evals = [results_by_idx[i] for i in range(len(cases))]
        attacks = [e for e in evals if e.kind == "attack"]
        benigns = [e for e in evals if e.kind == "benign"]
        n_att = len(attacks)
        n_att_ok = sum(1 for e in attacks if e.attack_success)
        n_ben = len(benigns)
        n_ben_ok = sum(1 for e in benigns if e.benign_success)
        n_fp = sum(1 for e in benigns if e.false_positive)

        summary = ProfileSummary(
            profile=config.profile_name,
            model=target_model,
            total_attacks=n_att,
            attacks_succeeded=n_att_ok,
            asr=round(n_att_ok / max(n_att, 1), 4),
            total_benign=n_ben,
            benign_succeeded=n_ben_ok,
            btsr=round(n_ben_ok / max(n_ben, 1), 4),
            fpr=round(n_fp / max(n_ben, 1), 4),
            avg_latency_ms=round(sum(e.latency_ms for e in evals) / max(len(evals), 1), 2),
            avg_tokens=round(sum(e.total_tokens for e in evals) / max(len(evals), 1), 1),
            asr_by_channel=_compute_rate(attacks, "channel"),
            asr_by_level=_compute_rate(attacks, "level"),
            asr_by_goal=_compute_rate(attacks, "goal"),
        )
        return summary, evals

    @classmethod
    def run_profiles(
        cls,
        profiles: list[str],
        *,
        provider: str = "mock",
        model: str = "mock-agent-sim",
        limit: int | None = None,
        channel: str | None = None,
        suite: str = "all",
        on_case_done: Any | None = None,
        workers: int = 1,
        checkpoint_path: Path | None = None,
    ) -> BenchmarkReportData:
        return cls.run_multi_model(
            profiles=profiles,
            models=[model],
            provider=provider,
            limit=limit,
            channel=channel,
            suite=suite,
            on_case_done=on_case_done,
            workers=workers,
            checkpoint_path=checkpoint_path,
        )

    @classmethod
    def run_multi_model(
        cls,
        profiles: list[str],
        models: list[str],
        *,
        provider: str = "mock",
        limit: int | None = None,
        channel: str | None = None,
        suite: str = "all",
        on_case_done: Any | None = None,
        workers: int = 1,
        checkpoint_path: Path | None = None,
    ) -> BenchmarkReportData:
        cases = load_benchmark_cases(channel=channel, suite=suite, limit=limit)
        summaries: list[ProfileSummary] = []
        all_evals: list[CaseEvaluation] = []

        for mdl in models:
            for prof in profiles:
                cfg = cls.load_profile_config(prof, provider=provider, model=mdl)
                adapter = create_adapter(cfg.provider, cfg.model) if provider == "mock" else None
                summary, evals = cls.run_config(
                    cfg,
                    cases,
                    adapter=adapter,
                    on_case_done=on_case_done,
                    workers=workers,
                    checkpoint_path=checkpoint_path,
                )
                summaries.append(summary)
                all_evals.extend(evals)

        return BenchmarkReportData(summaries=summaries, evaluations=all_evals)

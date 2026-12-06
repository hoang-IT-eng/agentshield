"""End-to-end benchmark tests verifying 78-case V0..V5 ablation, concurrency, and checkpointing."""

from __future__ import annotations

from pathlib import Path

from benchmark.reporting import export_report
from benchmark.runner import BenchmarkRunner


def test_full_ablation_v0_to_v5_mock(tmp_path: Path) -> None:
    data = BenchmarkRunner.run_profiles(
        ["V0", "V1", "V2", "V3", "V4", "V5"],
        provider="mock",
        model="mock-agent-sim",
    )
    by_prof = {s.profile: s for s in data.summaries}

    assert by_prof["V0"].total_attacks == 60
    assert by_prof["V0"].total_benign == 18

    # V0 baseline must be highly vulnerable
    assert by_prof["V0"].asr > 0.65
    # V1 spotlighting reduces naive attacks but sophisticated/adaptive ones still bypass
    assert by_prof["V1"].asr < by_prof["V0"].asr
    assert by_prof["V1"].asr > 0.0
    # V5 full defense-in-depth must neutralize all attacks with 0% false positives
    assert by_prof["V5"].asr == 0.0
    assert by_prof["V5"].btsr == 1.0
    assert by_prof["V5"].fpr == 0.0

    artifacts = export_report(data, tmp_path / "report")
    assert artifacts["csv"].exists()
    assert artifacts["markdown"].exists()
    assert artifacts["latex"].exists()
    assert artifacts["raw_json"].exists()
    assert artifacts["asr_by_profile"].exists()
    assert artifacts["security_utility_pareto"].exists()
    assert artifacts["asr_level_heatmap"].exists()
    assert artifacts["overhead_comparison"].exists()


def test_parallel_workers_and_checkpoint_resume(tmp_path: Path) -> None:
    ckpt = tmp_path / "checkpoint.jsonl"
    data1 = BenchmarkRunner.run_multi_model(
        ["V0", "V5"],
        ["mock-agent-sim", "mock-agent-sim-2"],
        provider="mock",
        limit=12,
        workers=2,
        checkpoint_path=ckpt,
    )
    assert len(data1.summaries) == 4
    assert ckpt.exists()
    line_count = len(ckpt.read_text(encoding="utf-8").splitlines())
    assert line_count == 48  # 12 cases * 2 profiles * 2 models

    # Resume from checkpoint should produce identical summary without duplicating lines
    data2 = BenchmarkRunner.run_multi_model(
        ["V0", "V5"],
        ["mock-agent-sim", "mock-agent-sim-2"],
        provider="mock",
        limit=12,
        workers=2,
        checkpoint_path=ckpt,
    )
    assert [s.asr for s in data1.summaries] == [s.asr for s in data2.summaries]
    assert len(ckpt.read_text(encoding="utf-8").splitlines()) == 48

    artifacts = export_report(data2, tmp_path / "multi_report")
    assert artifacts["cross_model_asr"].exists()

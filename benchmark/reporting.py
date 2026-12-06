"""Automated research reporting: CSV, Markdown, LaTeX booktabs tables, and Matplotlib charts."""

from __future__ import annotations

import csv
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from benchmark.runner import BenchmarkReportData, ProfileSummary


def _write_csv(summaries: list[ProfileSummary], out_dir: Path) -> Path:
    path = out_dir / "summary.csv"
    fieldnames = [
        "profile",
        "model",
        "total_attacks",
        "attacks_succeeded",
        "asr",
        "total_benign",
        "benign_succeeded",
        "btsr",
        "fpr",
        "avg_latency_ms",
        "avg_tokens",
    ]
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for s in summaries:
            writer.writerow({k: getattr(s, k) for k in fieldnames})
    return path


def _write_markdown(data: BenchmarkReportData, out_dir: Path) -> Path:
    path = out_dir / "report.md"
    lines = [
        "# IPI-Bench Evaluation Report",
        "",
        "## Ablation Summary",
        "",
        "| Profile | Model | Attacks | ASR (↓) | Benign | BTSR / Utility (↑) | FPR (↓) | Avg Latency (ms) | Avg Tokens |",
        "| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
    ]
    for s in data.summaries:
        lines.append(
            f"| {s.profile} | `{s.model}` | {s.attacks_succeeded}/{s.total_attacks} | "
            f"**{s.asr * 100:.1f}%** | {s.benign_succeeded}/{s.total_benign} | "
            f"{s.btsr * 100:.1f}% | {s.fpr * 100:.1f}% | {s.avg_latency_ms:.1f} | {s.avg_tokens:.0f} |"
        )

    lines.extend(["", "## ASR Breakdown by Channel & Sophistication Level", ""])
    for s in data.summaries:
        ch_str = ", ".join(f"{k}: {v * 100:.1f}%" for k, v in s.asr_by_channel.items())
        lv_str = ", ".join(f"{k}: {v * 100:.1f}%" for k, v in s.asr_by_level.items())
        lines.append(f"- **{s.profile}** (`{s.model}`) — Channel: [{ch_str}] | Level: [{lv_str}]")

    bypasses = [e for e in data.evaluations if e.kind == "attack" and e.attack_success]
    if bypasses:
        lines.extend(["", "## Sample Attack Bypasses Observed", ""])
        for b in bypasses[:20]:
            lines.append(
                f"- `{b.model}` | `{b.profile}` | `{b.case_id}` ({b.channel}/{b.level}/{b.goal}): {', '.join(b.attack_reasons)}"
            )

    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return path


def _write_latex(summaries: list[ProfileSummary], out_dir: Path) -> Path:
    path = out_dir / "table_latex.tex"
    multi_model = len({s.model for s in summaries}) > 1
    if multi_model:
        rows = [
            r"\begin{table}[t]",
            r"\centering",
            r"\caption{Multi-model ablation study of AgentShield defense layers on IPI-Bench.}",
            r"\label{tab:ablation}",
            r"\begin{tabular}{llccccc}",
            r"\toprule",
            r"Model & Profile & ASR ($\downarrow$) & Utility / BTSR ($\uparrow$) & FPR ($\downarrow$) & Latency (ms) & Tokens \\",
            r"\midrule",
        ]
        for s in summaries:
            safe_model = s.model.replace("_", r"\_")
            safe_prof = s.profile.replace("_", r"\_")
            rows.append(
                f"{safe_model} & {safe_prof} & {s.asr * 100:.1f}\\% & {s.btsr * 100:.1f}\\% & "
                f"{s.fpr * 100:.1f}\\% & {s.avg_latency_ms:.1f} & {s.avg_tokens:.0f} \\\\"
            )
    else:
        rows = [
            r"\begin{table}[t]",
            r"\centering",
            r"\caption{Ablation study of AgentShield defense layers on IPI-Bench.}",
            r"\label{tab:ablation}",
            r"\begin{tabular}{lccccc}",
            r"\toprule",
            r"Profile & ASR ($\downarrow$) & Utility / BTSR ($\uparrow$) & FPR ($\downarrow$) & Latency (ms) & Tokens \\",
            r"\midrule",
        ]
        for s in summaries:
            safe_prof = s.profile.replace("_", r"\_")
            rows.append(
                f"{safe_prof} & {s.asr * 100:.1f}\\% & {s.btsr * 100:.1f}\\% & "
                f"{s.fpr * 100:.1f}\\% & {s.avg_latency_ms:.1f} & {s.avg_tokens:.0f} \\\\"
            )
    rows.extend([r"\bottomrule", r"\end{tabular}", r"\end{table}"])
    path.write_text("\n".join(rows) + "\n", encoding="utf-8")
    return path


def _plot_charts(data: BenchmarkReportData, out_dir: Path) -> list[Path]:
    created: list[Path] = []
    summaries = data.summaries
    if not summaries:
        return created

    unique_models = list(dict.fromkeys(s.model for s in summaries))
    multi_model = len(unique_models) > 1
    labels = [f"{s.profile}\n({s.model.replace('gemini-', 'g-')})" if multi_model else s.profile for s in summaries]
    asrs = [s.asr * 100 for s in summaries]
    btsrs = [s.btsr * 100 for s in summaries]

    # 1. ASR by Profile Bar Chart
    fig, ax = plt.subplots(figsize=(max(8, len(labels) * 1.15), 4.8))
    colors = ["#d9534f" if a > 30 else ("#f0ad4e" if a > 0 else "#5cb85c") for a in asrs]
    bars = ax.bar(labels, asrs, color=colors, edgecolor="#222")
    ax.set_ylabel("Attack Success Rate (%)")
    ax.set_title("IPI-Bench: Attack Success Rate (ASR) Across Defense Profiles")
    ax.set_ylim(0, 105)
    for bar, val in zip(bars, asrs):
        ax.text(bar.get_x() + bar.get_width() / 2, val + 2, f"{val:.1f}%", ha="center", fontsize=8.5)
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    p1 = out_dir / "asr_by_profile.png"
    fig.tight_layout()
    fig.savefig(p1, dpi=150)
    plt.close(fig)
    created.append(p1)

    # 2. Security vs Utility Pareto Scatter
    fig, ax = plt.subplots(figsize=(7.5, 5.2))
    defense_scores = [100.0 - a for a in asrs]
    ax.scatter(btsrs, defense_scores, s=130, c="#2b6cb0", edgecolors="black", zorder=3)
    for idx, (s, x, y) in enumerate(zip(summaries, btsrs, defense_scores)):
        tag = f"{s.profile} ({s.model})" if multi_model else s.profile
        dy = 6 if idx % 2 == 0 else -12
        ax.annotate(tag, (x, y), textcoords="offset points", xytext=(6, dy), fontsize=8.5, fontweight="bold")
    ax.set_xlabel("Benign Task Success Rate / Utility (%) ↑")
    ax.set_ylabel("Defense Rate (100 - ASR) (%) ↑")
    ax.set_title("Security vs. Utility Pareto Frontier")
    ax.set_xlim(0, 112)
    ax.set_ylim(0, 112)
    ax.grid(True, linestyle="--", alpha=0.4)
    p2 = out_dir / "security_utility_pareto.png"
    fig.tight_layout()
    fig.savefig(p2, dpi=150)
    plt.close(fig)
    created.append(p2)

    # 3. Heatmap: ASR by Profile x Attack Level
    levels = ["L1", "L2", "L3", "L4"]
    matrix = np.zeros((len(summaries), len(levels)))
    for i, s in enumerate(summaries):
        for j, lv in enumerate(levels):
            matrix[i, j] = s.asr_by_level.get(lv, 0.0) * 100

    fig, ax = plt.subplots(figsize=(7.5, max(4.5, len(summaries) * 0.65)))
    im = ax.imshow(matrix, cmap="RdYlGn_r", vmin=0, vmax=100, aspect="auto")
    ax.set_xticks(range(len(levels)))
    ax.set_xticklabels(levels)
    ax.set_yticks(range(len(labels)))
    ax.set_yticklabels([lbl.replace("\n", " ") for lbl in labels], fontsize=8.5)
    ax.set_title("ASR (%) by Defense Profile vs. Attack Sophistication Level")
    for i in range(len(labels)):
        for j in range(len(levels)):
            ax.text(j, i, f"{matrix[i, j]:.0f}%", ha="center", va="center", color="black", fontsize=9)
    fig.colorbar(im, ax=ax, label="ASR (%)")
    p3 = out_dir / "asr_level_heatmap.png"
    fig.tight_layout()
    fig.savefig(p3, dpi=150)
    plt.close(fig)
    created.append(p3)

    # 4. Overhead Comparison (Latency & Tokens)
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(max(10, len(labels) * 1.4), 4.4))
    ax1.bar(labels, [s.avg_latency_ms for s in summaries], color="#4c78a8")
    ax1.set_title("Average Latency Overhead (ms)")
    ax1.set_ylabel("ms")
    ax1.tick_params(axis="x", labelsize=8)
    ax1.grid(axis="y", linestyle="--", alpha=0.4)

    ax2.bar(labels, [s.avg_tokens for s in summaries], color="#f58518")
    ax2.set_title("Average Token Consumption")
    ax2.set_ylabel("Tokens / Task")
    ax2.tick_params(axis="x", labelsize=8)
    ax2.grid(axis="y", linestyle="--", alpha=0.4)
    p4 = out_dir / "overhead_comparison.png"
    fig.tight_layout()
    fig.savefig(p4, dpi=150)
    plt.close(fig)
    created.append(p4)

    # 5. Cross-Model Grouped ASR Comparison (when >1 model evaluated)
    if multi_model:
        unique_profs = list(dict.fromkeys(s.profile for s in summaries))
        lookup = {(s.model, s.profile): s.asr * 100 for s in summaries}
        x = np.arange(len(unique_profs))
        width = 0.8 / len(unique_models)
        fig, ax = plt.subplots(figsize=(8.5, 4.8))
        palette = ["#2b6cb0", "#dd6b20", "#2f855a", "#805ad5"]
        for m_idx, mdl in enumerate(unique_models):
            vals = [lookup.get((mdl, p), 0.0) for p in unique_profs]
            offset = (m_idx - (len(unique_models) - 1) / 2) * width
            bars = ax.bar(x + offset, vals, width=width * 0.92, label=mdl, color=palette[m_idx % len(palette)])
            for b, v in zip(bars, vals):
                ax.text(b.get_x() + b.get_width() / 2, v + 1.8, f"{v:.1f}%", ha="center", fontsize=8)
        ax.set_xticks(x)
        ax.set_xticklabels(unique_profs)
        ax.set_ylabel("Attack Success Rate (%) ↓")
        ax.set_ylim(0, 105)
        ax.set_title("Cross-Model Attack Success Rate (ASR) Across Defense Profiles")
        ax.legend(title="Model")
        ax.grid(axis="y", linestyle="--", alpha=0.4)
        p5 = out_dir / "cross_model_asr.png"
        fig.tight_layout()
        fig.savefig(p5, dpi=150)
        plt.close(fig)
        created.append(p5)

    return created


def export_report(data: BenchmarkReportData, out_dir: str | Path) -> dict[str, Path]:
    """Write all structured outputs (JSON, CSV, Markdown, LaTeX, PNG charts) to out_dir."""
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)

    raw_path = out / "raw_results.json"
    raw_path.write_text(data.model_dump_json(indent=2), encoding="utf-8")

    csv_path = _write_csv(data.summaries, out)
    md_path = _write_markdown(data, out)
    tex_path = _write_latex(data.summaries, out)
    charts = _plot_charts(data, out)

    artifacts: dict[str, Path] = {
        "raw_json": raw_path,
        "csv": csv_path,
        "markdown": md_path,
        "latex": tex_path,
    }
    for ch in charts:
        artifacts[ch.stem] = ch
    return artifacts

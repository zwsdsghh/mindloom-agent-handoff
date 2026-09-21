#!/usr/bin/env python3
"""Three-panel radar chart for the v2 dual-judge open-consultation evaluation."""

from __future__ import annotations

import csv
import json
from collections import defaultdict
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np


HERE = Path(__file__).resolve().parent
FINAL_DIR = HERE.parents[1]
CASE_SCORES = FINAL_DIR / "case_scores.csv"
SUMMARY = FINAL_DIR / "summary.json"

DIMENSIONS = [
    ("contextual_fit", "Context"),
    ("empathic_attunement", "Empathy"),
    ("counseling_process", "Process"),
    ("clinical_next_step", "Next step"),
    ("factual_boundary", "Boundary"),
    ("language_utility", "Language"),
]

DATASETS = [
    ("PsyDTCorpus", "PsyDT"),
    ("audio_transcription_ABC", "ABC"),
    ("audio_transcription_family", "Family"),
]

COLORS = {
    "qwen3-omni-30b": "#D55E00",
    "qwen3-omni-30b-base": "#E69F00",
    "qwen3.8-27b": "#0072B2",
    "qwen3-32b": "#009E73",
    "qwen3-4b": "#56B4E9",
    "qwen2.5-vl-7b": "#CC79A7",
    "medgemma-27b-it": "#7B61A8",
    "lingshu-32b": "#7A7A7A",
    "hulu-med-32b": "#8C564B",
}

MARKERS = ["o", "s", "^", "D", "v", "P", "X", "<", ">"]
LINESTYLES = ["-", "--", "-.", ":", "-", "--", "-.", ":", "-"]


def load_case_means() -> tuple[dict, dict, list[dict]]:
    values: dict[tuple[str, str, str], list[float]] = defaultdict(list)
    case_counts: dict[tuple[str, str], set[str]] = defaultdict(set)
    with CASE_SCORES.open(encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            dataset = row["dataset"]
            model = row["model_name"]
            case_counts[(dataset, model)].add(row["case_id"])
            for key, _label in DIMENSIONS:
                values[(dataset, model, key)].append(float(row[key]))

    aggregate: dict[str, dict[str, dict[str, float]]] = defaultdict(lambda: defaultdict(dict))
    source_rows: list[dict] = []
    for (dataset, model, key), observations in sorted(values.items()):
        score = float(np.mean(observations))
        aggregate[dataset][model][key] = score
    normalized: dict[str, dict[str, dict[str, float]]] = defaultdict(lambda: defaultdict(dict))
    for dataset, _title in DATASETS:
        models = sorted(aggregate[dataset])
        for key, _label in DIMENSIONS:
            dimension_values = [aggregate[dataset][model][key] for model in models]
            low = min(dimension_values)
            high = max(dimension_values)
            span = high - low
            for model in models:
                raw = aggregate[dataset][model][key]
                score = (raw - low) / span if span > 0 else 0.5
                normalized[dataset][model][key] = score
                source_rows.append(
                    {
                        "dataset": dataset,
                        "model": model,
                        "dimension": key,
                        "case_macro_mean_raw_0_2": round(raw, 8),
                        "dimension_min": round(low, 8),
                        "dimension_max": round(high, 8),
                        "normalized_score_0_1": round(score, 8),
                        "independent_cases": len(case_counts[(dataset, model)]),
                    }
                )
    return aggregate, normalized, source_rows


def save_source_data(source_rows: list[dict]) -> None:
    csv_path = HERE / "radar_normalized_source_data.csv"
    with csv_path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(source_rows[0]))
        writer.writeheader()
        writer.writerows(source_rows)
    (HERE / "radar_normalized_source_data.json").write_text(
        json.dumps(source_rows, ensure_ascii=False, indent=2), encoding="utf-8"
    )


def main() -> None:
    aggregate, normalized, source_rows = load_case_means()
    save_source_data(source_rows)
    summary = json.loads(SUMMARY.read_text(encoding="utf-8"))
    model_order = [row["model_name"] for row in summary["model_summary"]]

    plt.rcParams.update(
        {
            "font.family": "sans-serif",
            "font.sans-serif": ["Arial", "DejaVu Sans", "sans-serif"],
            "font.size": 7,
            "axes.linewidth": 0.8,
            "legend.frameon": False,
            "svg.fonttype": "none",
            "pdf.fonttype": 42,
        }
    )

    fig = plt.figure(figsize=(7.2, 4.0), facecolor="white")
    angles = np.linspace(0, 2 * np.pi, len(DIMENSIONS), endpoint=False)
    closed_angles = np.r_[angles, angles[0]]
    legend_handles = []

    for panel_index, (dataset, title) in enumerate(DATASETS):
        ax = fig.add_axes([0.040 + panel_index * 0.330, 0.29, 0.255, 0.53], projection="polar")
        ax.set_theta_offset(np.pi / 2)
        ax.set_theta_direction(-1)
        ax.set_ylim(0, 1)
        ax.set_yticks([0.25, 0.50, 0.75, 1.0])
        ax.set_yticklabels([".25", ".50", ".75", "1"], fontsize=5.5, color="#65727E")
        ax.set_rlabel_position(15)
        ax.set_xticks(angles, [label for _key, label in DIMENSIONS], fontsize=5.5)
        ax.tick_params(axis="x", pad=6)
        ax.grid(color="#D5DBE1", linewidth=0.55)
        ax.spines["polar"].set_color("#AEB8C2")
        ax.set_title(title, fontsize=8, fontweight="bold", pad=14)
        fig.text(0.018 + panel_index * 0.330, 0.875, chr(97 + panel_index), fontsize=9, fontweight="bold")

        for model_index, model in enumerate(model_order):
            if model not in aggregate[dataset]:
                continue
            scores = np.array([normalized[dataset][model][key] for key, _label in DIMENSIONS])
            closed = np.r_[scores, scores[0]]
            is_reference = model == "qwen3-omni-30b"
            line, = ax.plot(
                closed_angles,
                closed,
                color=COLORS[model],
                linewidth=1.8 if is_reference else 0.85,
                marker=MARKERS[model_index],
                markersize=3.0 if is_reference else 2.2,
                linestyle=LINESTYLES[model_index],
                label=model,
                alpha=1.0 if is_reference else 0.88,
                zorder=6 if is_reference else 3,
            )
            if is_reference:
                ax.fill(closed_angles, closed, color=COLORS[model], alpha=0.045, zorder=1)
            if panel_index == 0:
                legend_handles.append(line)

    fig.text(
        0.5,
        0.985,
        "Open-consultation quality (per-dataset, per-dimension min–max normalized)",
        ha="center",
        va="top",
        fontsize=8.5,
        fontweight="bold",
    )
    fig.legend(
        handles=legend_handles,
        loc="lower center",
        bbox_to_anchor=(0.5, 0.025),
        ncol=3,
        fontsize=5.8,
        handlelength=2.4,
        columnspacing=1.5,
        labelspacing=0.8,
    )

    prefix = HERE / "open_consultation_v2_dual_judge_radar_normalized"
    fig.savefig(prefix.with_suffix(".svg"), bbox_inches="tight")
    fig.savefig(prefix.with_suffix(".pdf"), bbox_inches="tight")
    fig.savefig(prefix.with_suffix(".png"), dpi=300, bbox_inches="tight")
    fig.savefig(prefix.with_suffix(".tiff"), dpi=600, bbox_inches="tight", pil_kwargs={"compression": "tiff_lzw"})
    plt.close(fig)

    audit = {
        "figure_contract": {
            "core_conclusion": "Compare nine models across six behavior-anchored dimensions without hiding dataset heterogeneity.",
            "evidence_chain": "Three dataset panels; each spoke is min-max normalized across the nine models within that dataset and dimension.",
            "archetype": "quantitative grid",
            "backend": "python",
            "exports": ["svg", "pdf", "png_300dpi", "tiff_600dpi"],
        },
        "input_case_rows": sum(1 for _ in CASE_SCORES.open(encoding="utf-8-sig")) - 1,
        "source_rows": len(source_rows),
        "datasets": [dataset for dataset, _title in DATASETS],
        "models": model_order,
        "dimensions": [key for key, _label in DIMENSIONS],
        "scale": "per_dataset_per_dimension_min_max_0_1",
        "zero_span_policy": "0.5 (not triggered in this dataset)",
        "raw_scores_preserved": True,
        "exclusions": [],
        "reference_highlight": "qwen3-omni-30b",
    }
    (HERE / "figure_qa_normalized.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(audit, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

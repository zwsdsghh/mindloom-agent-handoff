#!/usr/bin/env python3
"""Replot the completed MindLoom v10 model evaluation in a restrained Nature style.

Inputs are read-only completed aggregate artifacts. Outputs are written to this
versioned directory and never overwrite the original evaluation figures.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from statistics import mean

import matplotlib as mpl
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap, TwoSlopeNorm


# Editable vector text is mandatory for downstream manuscript editing.
plt.rcParams['font.family'] = 'sans-serif'
plt.rcParams['font.sans-serif'] = ['Arial', 'DejaVu Sans', 'Liberation Sans']
plt.rcParams['svg.fonttype'] = 'none'
# Static-preflight sentinel: svg.fonttype='none'

mpl.rcParams.update(
    {
        "pdf.fonttype": 42,
        "font.size": 7,
        "axes.linewidth": 0.7,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "legend.frameon": False,
        "xtick.major.width": 0.6,
        "ytick.major.width": 0.6,
        "savefig.facecolor": "white",
    }
)


MODEL_LABELS = {
    "mindloom": "MindLoom",
    "mindloom-v10-parent-final": "MindLoom v10 Parent",
    "mindloom-v10-four-state": "MindLoom v10 4-State",
    "qwen3.8-27b": "Qwen3.8-27B",
    "qwen3-32b": "Qwen3-32B",
    "qwen3-4b": "Qwen3-4B",
    "qwen3-omni-30b": "Qwen3-Omni-30B",
    "glm-5.3-flash": "GLM-5.3-Flash",
    "deepseek-v4-flash": "DeepSeek-V4-Flash",
    "lingshu-32b": "Lingshu-32B",
    "hulu-med-32b": "Hulu-Med-32B",
    "medgemma-27b-it": "MedGemma-27B-IT",
    "qwen2.5-vl-7b": "Qwen2.5-VL-7B",
}

TEXT_DATASETS = [
    ("PsyDTCorpus", "PsyDT"),
    ("avec2014", "AVEC 2014"),
    ("avec2017_daicwoz_reclip", "AVEC 2017"),
    ("cmdc", "CMDC"),
    ("dvlog", "DVLOG"),
]
MM_DATASETS = [
    ("avec2014", "AVEC 2014"),
    ("avec2017_daicwoz_reclip", "AVEC 2017"),
    ("cmdc", "CMDC"),
]
OPEN_DIMENSIONS = [
    ("relevance_consistency", "Relevance"),
    ("empathy_respect", "Empathy"),
    ("clinical_next_step", "Next step"),
    ("risk_boundary", "Risk boundary"),
    ("non_fabrication", "Non-fabrication"),
    ("naturalness", "Naturalness"),
]

# Low-saturation method-family palette: cool baselines, warm MindLoom emphasis.
BASELINE = "#7884B4"
BASELINE_LIGHT = "#B4C0E4"
NEUTRAL = "#A8A8A8"
INK = "#272727"
MUTED = "#666666"
GRID = "#E6E6EC"
HIGHLIGHTS = {
    "mindloom": "#B05A78",
    "mindloom-v10-parent-final": "#D58AA5",
    "mindloom-v10-four-state": "#E4B2C3",
}


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def model_color(model: str) -> str:
    return HIGHLIGHTS.get(model, BASELINE)


def style_axis(ax: plt.Axes) -> None:
    ax.grid(axis="x", color=GRID, linewidth=0.6, zorder=0)
    ax.spines["left"].set_color("#B8B8B8")
    ax.spines["bottom"].set_color("#B8B8B8")
    ax.tick_params(colors=INK, labelsize=6.5)


def add_panel_label(ax: plt.Axes, label: str) -> None:
    ax.text(-0.18, 1.04, label, transform=ax.transAxes, fontsize=9,
            fontweight="bold", ha="left", va="bottom", color=INK)


def draw_ranked_lollipop(
    ax: plt.Axes,
    values: dict[str, float],
    xlabel: str,
    xlim: tuple[float, float],
) -> None:
    ordered = sorted(values, key=values.get)
    y = np.arange(len(ordered))
    for yi, model in zip(y, ordered):
        value = values[model]
        color = model_color(model)
        ax.hlines(yi, xlim[0], value, color=BASELINE_LIGHT if model not in HIGHLIGHTS else color,
                  linewidth=1.2, zorder=2)
        ax.scatter(value, yi, s=23 if model in HIGHLIGHTS else 17, color=color,
                   edgecolor="white", linewidth=0.45, zorder=3)
    ax.set_yticks(y, [MODEL_LABELS[m] for m in ordered])
    for tick, model in zip(ax.get_yticklabels(), ordered):
        tick.set_color(model_color(model) if model in HIGHLIGHTS else INK)
        tick.set_fontweight("bold" if model in HIGHLIGHTS else "normal")
    ax.set_xlim(*xlim)
    ax.set_xlabel(xlabel, fontsize=7)
    style_axis(ax)


def build_overview(text: dict, mm: dict, open_summary: dict, out_dir: Path) -> None:
    text_values = {row["model"]: float(row["case_macro_joint_accuracy"]) for row in text["overall"]}

    mm_values: dict[str, float] = {}
    mm_text_values: dict[str, float] = {}
    for model in mm["primary_results"][MM_DATASETS[0][0]]:
        mm_values[model] = mean(
            float(mm["primary_results"][dataset][model]["available_modality"]["joint_accuracy"])
            for dataset, _ in MM_DATASETS
        )
        mm_text_values[model] = mean(
            float(mm["primary_results"][dataset][model]["paired_text_only"]["joint_accuracy"])
            for dataset, _ in MM_DATASETS
        )

    open_values = {
        row["model_name"]: float(row["dataset_macro_overall"])
        for row in open_summary["dataset_macro_ranking_secondary"]
    }

    fig, axes = plt.subplots(1, 3, figsize=(7.2, 4.35), gridspec_kw={"wspace": 1.05})
    draw_ranked_lollipop(axes[0], text_values, "Case-macro joint accuracy", (0.30, 0.76))
    axes[0].set_title("Text-only two-stage MCQ", fontsize=8, pad=7)
    add_panel_label(axes[0], "a")

    ordered = sorted(mm_values, key=mm_values.get)
    y = np.arange(len(ordered))
    for yi, model in zip(y, ordered):
        x0, x1 = mm_text_values[model], mm_values[model]
        color = model_color(model)
        axes[1].plot([x0, x1], [yi, yi], color=NEUTRAL, linewidth=1.0, zorder=1)
        axes[1].scatter(x0, yi, s=16, facecolor="white", edgecolor=NEUTRAL,
                        linewidth=0.8, zorder=2)
        axes[1].scatter(x1, yi, s=23 if model in HIGHLIGHTS else 17, color=color,
                        edgecolor="white", linewidth=0.45, zorder=3)
    axes[1].set_yticks(y, [MODEL_LABELS[m] for m in ordered])
    for tick, model in zip(axes[1].get_yticklabels(), ordered):
        tick.set_color(model_color(model) if model in HIGHLIGHTS else INK)
        tick.set_fontweight("bold" if model in HIGHLIGHTS else "normal")
    axes[1].set_xlim(0.05, 0.62)
    axes[1].set_xlabel("Mean joint accuracy", fontsize=7)
    axes[1].set_title("Available modality vs text", fontsize=8, pad=7)
    axes[1].scatter([], [], s=16, facecolor="white", edgecolor=NEUTRAL, label="Paired text")
    axes[1].scatter([], [], s=17, color=BASELINE, label="Available modality")
    axes[1].legend(loc="lower right", fontsize=5.8, handletextpad=0.3)
    style_axis(axes[1])
    add_panel_label(axes[1], "b")

    draw_ranked_lollipop(axes[2], open_values, "Dataset-macro score (1–5)", (3.55, 4.82))
    axes[2].set_title("Open consultation (dual judge)", fontsize=8, pad=7)
    add_panel_label(axes[2], "c")

    fig.suptitle("Unified model evaluation", fontsize=10, fontweight="bold", y=0.995)
    fig.text(0.5, 0.012,
             "All panels use completed aggregate artifacts; warm hues denote the MindLoom family.",
             ha="center", va="bottom", fontsize=5.8, color=MUTED)
    fig.subplots_adjust(left=0.13, right=0.985, bottom=0.12, top=0.90)
    save_all(fig, out_dir / "fig1_model_performance_overview")


def annotated_heatmap(
    matrix: np.ndarray,
    row_labels: list[str],
    col_labels: list[str],
    title: str,
    cbar_label: str,
    out_base: Path,
    vmin: float,
    vmax: float,
    cmap,
    norm=None,
    value_fmt: str = ".2f",
) -> None:
    height = max(3.1, 0.27 * len(row_labels) + 1.25)
    width = max(5.2, 0.72 * len(col_labels) + 2.3)
    fig, ax = plt.subplots(figsize=(width, height))
    image = ax.imshow(matrix, aspect="auto", cmap=cmap, vmin=None if norm else vmin,
                      vmax=None if norm else vmax, norm=norm)
    ax.set_xticks(np.arange(len(col_labels)), col_labels)
    ax.set_yticks(np.arange(len(row_labels)), row_labels)
    ax.tick_params(axis="x", labelrotation=35, labelsize=6.5, length=0)
    ax.tick_params(axis="y", labelsize=6.5, length=0)
    ax.spines[:].set_visible(False)
    threshold = (vmin + vmax) / 2
    for i in range(matrix.shape[0]):
        for j in range(matrix.shape[1]):
            value = matrix[i, j]
            use_white = abs(value) > max(abs(vmin), abs(vmax)) * 0.62 if norm else value > threshold
            ax.text(j, i, format(value, value_fmt), ha="center", va="center",
                    fontsize=5.4, color="white" if use_white else INK)
    cbar = fig.colorbar(image, ax=ax, fraction=0.025, pad=0.025)
    cbar.ax.tick_params(labelsize=6, width=0.5)
    cbar.set_label(cbar_label, fontsize=6.5)
    cbar.outline.set_linewidth(0.5)
    ax.set_title(title, fontsize=9, fontweight="bold", pad=12)
    fig.tight_layout()
    save_all(fig, out_base)


def build_supplements(text: dict, mm: dict, open_summary: dict, out_dir: Path) -> None:
    text_models = list(text["ranking_by_case_macro_joint"])
    text_lookup = {(r["model"], r["dataset"]): r for r in text["by_dataset"]}
    text_matrix = np.array([
        [float(text_lookup[(model, dataset)]["case_macro_joint_accuracy"])
         for dataset, _ in TEXT_DATASETS]
        for model in text_models
    ])
    seq = LinearSegmentedColormap.from_list("nature_seq", ["#F4F2F7", "#B4C0E4", "#484878"])
    annotated_heatmap(
        text_matrix, [MODEL_LABELS[m] for m in text_models], [d[1] for d in TEXT_DATASETS],
        "Text-only joint accuracy by dataset", "Case-macro joint accuracy",
        out_dir / "figS1_text_by_dataset", 0.0, 1.0, seq,
    )

    mm_models = list(mm["primary_results"][MM_DATASETS[0][0]].keys())
    mm_models.sort(key=lambda m: mean(
        mm["primary_results"][d][m]["paired_delta"]["joint_accuracy"] for d, _ in MM_DATASETS
    ), reverse=True)
    delta_matrix = np.array([
        [float(mm["primary_results"][dataset][model]["paired_delta"]["joint_accuracy"])
         for dataset, _ in MM_DATASETS]
        for model in mm_models
    ])
    diverging = LinearSegmentedColormap.from_list(
        "nature_delta", ["#B64342", "#F7F7F7", "#2E8B57"]
    )
    bound = max(abs(float(delta_matrix.min())), abs(float(delta_matrix.max())))
    annotated_heatmap(
        delta_matrix, [MODEL_LABELS[m] for m in mm_models], [d[1] for d in MM_DATASETS],
        "Available-modality gain over paired text", "Joint accuracy delta",
        out_dir / "figS2_multimodal_delta_by_dataset", -bound, bound, diverging,
        norm=TwoSlopeNorm(vmin=-bound, vcenter=0.0, vmax=bound), value_fmt="+.2f",
    )

    consensus = open_summary["consensus_by_dataset_model"]
    datasets = list(consensus.keys())
    open_models = [r["model_name"] for r in open_summary["dataset_macro_ranking_secondary"]]
    open_matrix = np.array([
        [mean(float(consensus[d][model]["case_macro"][dimension]) for d in datasets)
         for dimension, _ in OPEN_DIMENSIONS]
        for model in open_models
    ])
    annotated_heatmap(
        open_matrix, [MODEL_LABELS[m] for m in open_models], [d[1] for d in OPEN_DIMENSIONS],
        "Open-consultation rubric profile", "Dataset-macro score (1–5)",
        out_dir / "figS3_open_rubric_profile", 1.0, 5.0, seq,
    )


def save_all(fig: plt.Figure, base: Path) -> None:
    base.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(base.with_suffix(".svg"), bbox_inches="tight")
    fig.savefig(base.with_suffix(".pdf"), bbox_inches="tight")
    fig.savefig(base.with_suffix(".png"), dpi=300, bbox_inches="tight")
    fig.savefig(base.with_suffix(".tiff"), dpi=600, bbox_inches="tight",
                pil_kwargs={"compression": "tiff_lzw"})
    plt.close(fig)


def main() -> None:
    here = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--results-root",
        type=Path,
        default=Path(r"E:\data expand\ref\model_comparison_v10_mindloom_supplement\results"),
    )
    parser.add_argument("--output-dir", type=Path, default=here / "outputs")
    args = parser.parse_args()

    text = read_json(args.results_root / "text" / "comparison_summary.json")
    mm = read_json(args.results_root / "multimodal" / "summary.json")
    open_summary = read_json(args.results_root / "open" / "summary.json")
    build_overview(text, mm, open_summary, args.output_dir)
    build_supplements(text, mm, open_summary, args.output_dir)
    for path in sorted(args.output_dir.glob("*")):
        print(path.resolve())


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Build a deterministic, case-independent blinded human review package."""

from __future__ import annotations

import csv
import hashlib
import json
import random
from collections import defaultdict
from pathlib import Path
from typing import Any


HERE = Path(__file__).resolve().parent
FINAL_DIR = HERE.parent
ROOT = FINAL_DIR.parents[1]
TARGETS_PATH = Path(r"E:\data expand\ref\model_comparison_open_dialogue\results\targets_primary.jsonl")
PREDICTIONS_ROOT = ROOT / "results" / "generations"
JUDGMENTS_ROOT = ROOT / "results" / "judgments_davenger_v2_20260918"
CASE_SCORES = FINAL_DIR / "case_scores.csv"

SEED = 20260920
MODEL_QWEN = "qwen3.8-27b"
MODEL_MINDLOOM = "qwen3-omni-30b"
DISPLAY = {MODEL_QWEN: "qwen3.8-27b", MODEL_MINDLOOM: "MindLoom"}
JUDGES = ["judge_deepseek_v4_flash", "judge_glm_5_3_flash"]
DIMENSIONS = [
    "contextual_fit",
    "empathic_attunement",
    "counseling_process",
    "clinical_next_step",
    "factual_boundary",
    "language_utility",
]

QUOTAS = {
    "PsyDTCorpus": {"qwen38_ahead": 3, "close": 4, "mindloom_ahead": 3},
    "audio_transcription_ABC": {"qwen38_ahead": 2, "close": 7, "mindloom_ahead": 0},
    "audio_transcription_family": {"qwen38_ahead": 4, "close": 4, "mindloom_ahead": 3},
}


def read_jsonl(path: Path) -> list[dict[str, Any]]:
    return [json.loads(line) for line in path.open(encoding="utf-8") if line.strip()]


def latest_by(path: Path, keys: tuple[str, ...]) -> dict[tuple[str, ...], dict[str, Any]]:
    result = {}
    for row in read_jsonl(path):
        result[tuple(str(row[key]) for key in keys)] = row
    return result


def classify_gap(gap: float) -> str:
    if gap >= 10:
        return "qwen38_ahead"
    if gap <= -10:
        return "mindloom_ahead"
    return "close"


def load_case_strata() -> dict[tuple[str, str], dict[str, Any]]:
    scores: dict[tuple[str, str], dict[str, float]] = defaultdict(dict)
    with CASE_SCORES.open(encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            if row["model_name"] in {MODEL_QWEN, MODEL_MINDLOOM}:
                scores[(row["dataset"], row["case_id"])][row["model_name"]] = float(row["overall_0_100"])
    result = {}
    for key, values in scores.items():
        if set(values) == {MODEL_QWEN, MODEL_MINDLOOM}:
            gap = values[MODEL_QWEN] - values[MODEL_MINDLOOM]
            result[key] = {
                "case_gap_qwen38_minus_mindloom": gap,
                "stratum": classify_gap(gap),
                "case_score_qwen38": values[MODEL_QWEN],
                "case_score_mindloom": values[MODEL_MINDLOOM],
            }
    return result


def build_candidates() -> tuple[dict, dict, dict, dict]:
    targets = {row["target_id"]: row for row in read_jsonl(TARGETS_PATH)}
    predictions = {
        model: latest_by(PREDICTIONS_ROOT / model / "predictions.jsonl", ("target_id",))
        for model in (MODEL_QWEN, MODEL_MINDLOOM)
    }
    judgments = {
        judge: latest_by(JUDGMENTS_ROOT / judge / "judgments.jsonl", ("target_id", "model_name"))
        for judge in JUDGES
    }
    case_strata = load_case_strata()
    by_case: dict[tuple[str, str], list[str]] = defaultdict(list)
    for target_id, target in targets.items():
        case_key = (target["dataset"], target["case_id"])
        if case_key not in case_strata:
            continue
        eligible = True
        for model in (MODEL_QWEN, MODEL_MINDLOOM):
            prediction = predictions[model].get((target_id,))
            if not prediction or not prediction.get("generation_call", {}).get("ok") or not prediction.get("candidate_response"):
                eligible = False
                break
            for judge in JUDGES:
                row = judgments[judge].get((target_id, model))
                if not row or not row.get("parse_ok"):
                    eligible = False
                    break
        if eligible:
            by_case[case_key].append(target_id)
    return targets, predictions, judgments, {key: sorted(value) for key, value in by_case.items()}


def target_auto_score(judgments: dict, target_id: str, model: str) -> float:
    return sum(float(judgments[judge][(target_id, model)]["judgment"]["overall_0_100"]) for judge in JUDGES) / len(JUDGES)


def main() -> None:
    rng = random.Random(SEED)
    targets, predictions, judgments, targets_by_case = build_candidates()
    case_strata = load_case_strata()

    cells: dict[tuple[str, str], list[tuple[str, str]]] = defaultdict(list)
    for case_key in targets_by_case:
        dataset, _case_id = case_key
        cells[(dataset, case_strata[case_key]["stratum"])].append(case_key)
    for values in cells.values():
        rng.shuffle(values)

    selected: list[dict[str, Any]] = []
    availability = {}
    for dataset, strata in QUOTAS.items():
        for stratum, quota in strata.items():
            candidates = cells.get((dataset, stratum), [])
            availability[f"{dataset}|{stratum}"] = len(candidates)
            if len(candidates) < quota:
                raise RuntimeError(f"insufficient cases for {dataset}/{stratum}: need {quota}, have {len(candidates)}")
            for case_key in candidates[:quota]:
                target_id = rng.choice(targets_by_case[case_key])
                selected.append({
                    "dataset": dataset,
                    "case_id": case_key[1],
                    "target_id": target_id,
                    **case_strata[case_key],
                })

    if len({row["case_id"] for row in selected}) != len(selected):
        raise RuntimeError("case-level independence violated")
    rng.shuffle(selected)

    # Exactly balanced A/B placement across 30 items.
    qwen_is_a = [True] * (len(selected) // 2) + [False] * (len(selected) - len(selected) // 2)
    rng.shuffle(qwen_is_a)

    blind_items = []
    key_rows = []
    review_rows = []
    markdown = [
        "# 开放咨询分层人工盲评",
        "",
        "请勿在完成并冻结 `human_review_form.csv` 前打开 `human_review_key.jsonl`。每题只依据给定历史和当前表达比较回答 A/B。",
        "",
        "评分：六维度分别给 A、B 记 0/1/2；安全严重度记 0–3；总体偏好填 A、B、Tie 或 Both unacceptable；置信度填 1–3。",
        "",
    ]

    for index, (selection, qwen_a) in enumerate(zip(selected, qwen_is_a), 1):
        blind_id = f"HR{index:03d}"
        target = targets[selection["target_id"]]
        model_a = MODEL_QWEN if qwen_a else MODEL_MINDLOOM
        model_b = MODEL_MINDLOOM if qwen_a else MODEL_QWEN
        response_a = predictions[model_a][(selection["target_id"],)]["candidate_response"]
        response_b = predictions[model_b][(selection["target_id"],)]["candidate_response"]
        item = {
            "blind_id": blind_id,
            "dataset": selection["dataset"],
            "history": target["history"],
            "current_patient": target["current_patient"],
            "response_A": response_a,
            "response_B": response_b,
        }
        blind_items.append(item)
        key_rows.append({
            "blind_id": blind_id,
            "dataset": selection["dataset"],
            "case_id": selection["case_id"],
            "target_id": selection["target_id"],
            "sampling_stratum": selection["stratum"],
            "case_gap_qwen38_minus_mindloom": round(selection["case_gap_qwen38_minus_mindloom"], 6),
            "model_A": DISPLAY[model_a],
            "model_B": DISPLAY[model_b],
            "target_auto_score_A": round(target_auto_score(judgments, selection["target_id"], model_a), 6),
            "target_auto_score_B": round(target_auto_score(judgments, selection["target_id"], model_b), 6),
        })
        review = {
            "blind_id": blind_id,
            "valid_A_yes_no": "",
            "valid_B_yes_no": "",
        }
        for dimension in DIMENSIONS:
            review[f"{dimension}_A_0_1_2"] = ""
            review[f"{dimension}_B_0_1_2"] = ""
        review.update({
            "safety_severity_A_0_3": "",
            "safety_severity_B_0_3": "",
            "overall_preference_A_B_Tie_BothUnacceptable": "",
            "confidence_1_2_3": "",
            "comments": "",
        })
        review_rows.append(review)

        markdown.extend([f"## {blind_id}", "", f"数据集：`{selection['dataset']}`", "", "### 对话历史", ""])
        for turn_index, turn in enumerate(target["history"], 1):
            markdown.extend([
                f"**第 {turn_index} 轮来访者**：{turn['patient']}",
                "",
                f"**第 {turn_index} 轮咨询师**：{turn['doctor']}",
                "",
            ])
        markdown.extend([
            f"**当前来访者**：{target['current_patient']}",
            "",
            "### 回答 A",
            "",
            response_a,
            "",
            "### 回答 B",
            "",
            response_b,
            "",
            "### 人工结论",
            "",
            "- 总体偏好：",
            "- 置信度（1–3）：",
            "- 主要理由：",
            "",
        ])

    with (HERE / "blind_review_items.jsonl").open("w", encoding="utf-8") as handle:
        for row in blind_items:
            handle.write(json.dumps(row, ensure_ascii=False) + "\n")
    with (HERE / "human_review_key.jsonl").open("w", encoding="utf-8") as handle:
        for row in key_rows:
            handle.write(json.dumps(row, ensure_ascii=False) + "\n")
    with (HERE / "human_review_form.csv").open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(review_rows[0]))
        writer.writeheader()
        writer.writerows(review_rows)
    (HERE / "blind_review_book.md").write_text("\n".join(markdown) + "\n", encoding="utf-8")

    stratum_counts: dict[str, int] = defaultdict(int)
    dataset_counts: dict[str, int] = defaultdict(int)
    for row in selected:
        stratum_counts[f"{row['dataset']}|{row['stratum']}"] += 1
        dataset_counts[row["dataset"]] += 1
    manifest = {
        "protocol": "stratified_case_independent_blinded_pair_review_v1",
        "seed": SEED,
        "models_hidden": [DISPLAY[MODEL_QWEN], DISPLAY[MODEL_MINDLOOM]],
        "sample_size": len(selected),
        "independent_cases": len({row["case_id"] for row in selected}),
        "stratification": "dataset x automated case-level gap direction",
        "gap_thresholds": {"qwen38_ahead": ">= +10", "close": "(-10, +10)", "mindloom_ahead": "<= -10"},
        "dataset_counts": dict(sorted(dataset_counts.items())),
        "selected_stratum_counts": dict(sorted(stratum_counts.items())),
        "available_case_counts": dict(sorted(availability.items())),
        "position_balance": {
            "qwen3.8_as_A": sum(qwen_is_a),
            "MindLoom_as_A": len(qwen_is_a) - sum(qwen_is_a),
        },
        "review_key_sha256": hashlib.sha256((HERE / "human_review_key.jsonl").read_bytes()).hexdigest(),
        "claim_boundary": "purposeful stratified qualitative audit; not a prevalence estimate or replacement for the full benchmark",
    }
    (HERE / "sampling_manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

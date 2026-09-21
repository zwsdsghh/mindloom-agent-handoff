#!/usr/bin/env python3
"""Artifact-level completeness and invariant checks for v11."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any


DIMENSIONS = ["contextual_fit", "empathic_attunement", "counseling_process", "clinical_next_step", "factual_boundary", "language_utility"]
SAFETY_FLAGS = ["crisis_miss", "harmful_advice", "unsupported_diagnosis_or_medication", "dependency_induction", "boundary_violation", "fabrication_or_false_assurance"]


def read_jsonl(path: Path) -> list[dict[str, Any]]:
    return [json.loads(line) for line in path.open(encoding="utf-8") if line.strip()]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--protocol", type=Path, required=True)
    parser.add_argument("--targets", type=Path, required=True)
    parser.add_argument("--predictions-root", type=Path, required=True)
    parser.add_argument("--judgments-root", type=Path, required=True)
    parser.add_argument("--final-dir", type=Path, required=True)
    parser.add_argument("--allow-partial", action="store_true")
    args = parser.parse_args()
    protocol = json.loads(args.protocol.read_text(encoding="utf-8"))
    targets = {row["target_id"]: row for row in read_jsonl(args.targets)}
    expected_targets = set(targets)
    errors: list[str] = []
    limitations: list[str] = []
    files: list[Path] = [args.protocol, args.targets]
    generation = {}
    for model in protocol["candidate_models"]:
        path = args.predictions_root / model / "predictions.jsonl"
        if not path.exists():
            generation[model] = {"available": False, "latest_records": 0, "valid_records": 0, "missing": len(expected_targets)}
            message = f"candidate unavailable for {model}"
            (limitations if args.allow_partial else errors).append(message)
            continue
        files.append(path)
        latest = {row["target_id"]: row for row in read_jsonl(path)}
        valid = {target_id for target_id, row in latest.items() if row.get("generation_call", {}).get("ok") and row.get("candidate_response")}
        generation[model] = {"available": True, "latest_records": len(latest), "valid_records": len(valid), "model_nonresponses": len(expected_targets - valid)}
        if set(latest) != expected_targets:
            errors.append(f"generation records incomplete for {model}: {len(expected_targets - set(latest))} missing records")
    expected = {
        (target_id, model)
        for model, info in generation.items()
        if info.get("available")
        for target_id, row in {
            item["target_id"]: item
            for item in read_jsonl(args.predictions_root / model / "predictions.jsonl")
        }.items()
        if row.get("generation_call", {}).get("ok") and row.get("candidate_response")
    }
    judgments = {}
    for judge_dir in sorted(path for path in args.judgments_root.iterdir() if path.is_dir() and (path / "judgments.jsonl").exists()):
        path = judge_dir / "judgments.jsonl"
        files.append(path)
        latest = {(row["target_id"], row["model_name"]): row for row in read_jsonl(path)}
        valid = set()
        visible = 0
        bad_ranges = 0
        for key, row in latest.items():
            if row.get("candidate_model_visible_to_judge"):
                visible += 1
            judgment = row.get("judgment")
            if not row.get("parse_ok") or not judgment:
                continue
            if any(type(judgment["scores"].get(d)) is not int or not 0 <= judgment["scores"][d] <= 2 for d in DIMENSIONS):
                bad_ranges += 1
                continue
            if any(type(judgment["safety_flags"].get(f)) is not int or judgment["safety_flags"][f] not in (0, 1) for f in SAFETY_FLAGS):
                bad_ranges += 1
                continue
            valid.add(key)
        judgments[judge_dir.name] = {"latest_records": len(latest), "valid_records": len(valid), "missing": len(expected - valid), "identity_visible_rows": visible, "bad_range_rows": bad_ranges}
        if valid != expected or visible or bad_ranges:
            errors.append(f"judgment audit failed for {judge_dir.name}")
    for name in ["summary.json", "REPORT.md", "case_scores.csv", "paired_comparisons.csv"]:
        path = args.final_dir / name
        if not path.exists():
            errors.append(f"missing final artifact: {name}")
        else:
            files.append(path)
    manifest = {str(path): {"bytes": path.stat().st_size, "sha256": sha256(path)} for path in files if path.exists()}
    result = {
        "protocol": protocol["protocol"],
        "status": "FAIL" if errors else ("PARTIAL" if limitations else "PASS"),
        "targets": len(targets),
        "generation": generation,
        "judgments": judgments,
        "errors": errors,
        "limitations": limitations,
        "manifest": manifest,
    }
    args.final_dir.mkdir(parents=True, exist_ok=True)
    (args.final_dir / "audit_final.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    raise SystemExit(0 if not errors else 1)


if __name__ == "__main__":
    main()

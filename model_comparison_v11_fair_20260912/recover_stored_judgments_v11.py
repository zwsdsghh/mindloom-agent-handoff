#!/usr/bin/env python3
"""Recover parseable judgments from already stored raw Judge responses."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from judge_pointwise_v11 import parse_judgment, read_jsonl


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--judgments", type=Path, required=True)
    args = parser.parse_args()

    rows = read_jsonl(args.judgments)
    latest = {(row["target_id"], row["model_name"]): row for row in rows}
    recovered: list[dict] = []
    for row in latest.values():
        if row.get("parse_ok"):
            continue
        parsed = None
        source_call_index = None
        for index, call in enumerate(row.get("judge_calls") or []):
            if call.get("ok") and call.get("text"):
                parsed = parse_judgment(call["text"], row["blind_id"])
                if parsed is not None:
                    source_call_index = index
                    break
        if parsed is None:
            continue
        updated = dict(row)
        updated["parse_ok"] = True
        updated["judgment"] = parsed
        updated["parser_recovery"] = {
            "method": "stored_raw_response_forward_outer_json_scan",
            "new_inference_call": False,
            "source_call_index": source_call_index,
        }
        recovered.append(updated)

    if recovered:
        with args.judgments.open("a", encoding="utf-8") as output:
            for row in recovered:
                output.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(json.dumps({"latest_before": len(latest), "recovered": len(recovered)}, ensure_ascii=False))


if __name__ == "__main__":
    main()

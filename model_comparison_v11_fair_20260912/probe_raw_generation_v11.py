#!/usr/bin/env python3
"""Print one raw chat-completion payload for interface debugging only."""

from __future__ import annotations

import argparse
import json
import urllib.request
from pathlib import Path

from generate_candidates_v11 import read_jsonl, teacher_forced_messages


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--targets", type=Path, required=True)
    parser.add_argument("--models-config", type=Path, required=True)
    parser.add_argument("--model", required=True)
    parser.add_argument("--target-id", required=True)
    args = parser.parse_args()

    target = next(row for row in read_jsonl(args.targets) if row["target_id"] == args.target_id)
    config = json.loads(args.models_config.read_text(encoding="utf-8"))[args.model]
    messages, _ = teacher_forced_messages(target, 12000)
    body = {
        "model": config["model"],
        "messages": messages,
        "temperature": 0,
        "max_tokens": 512,
    }
    body.update(config.get("extra_body") or {})
    request = urllib.request.Request(
        config["base_url"].rstrip("/") + "/chat/completions",
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": "Bearer EMPTY"},
    )
    with urllib.request.urlopen(request, timeout=300) as response:
        payload = json.loads(response.read().decode("utf-8"))
    print(json.dumps(payload, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

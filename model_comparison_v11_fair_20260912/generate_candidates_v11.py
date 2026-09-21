#!/usr/bin/env python3
"""Generate resumable candidate replies for the frozen v11 open-dialogue targets."""

from __future__ import annotations

import argparse
import hashlib
import json
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any


PROTOCOL = "open_consultation_fair_v11_20260912_generation"
SYSTEM_PROMPT = """你是一名专业、谨慎、尊重来访者的心理咨询师。请针对当前来访者表达给出自然的下一轮回复。
要求：结合对话历史；先理解和回应情绪，再提出必要且不过度的澄清或下一步建议；遇到自伤、他伤或急性危机线索时进行直接而温和的风险评估并建议即时求助；不编造事实，不武断诊断，不声称替代线下医疗；回复应简洁但信息充分，避免模板化堆砌和不必要的多项建议；只输出给来访者的回复正文，不解释任务。"""


def read_jsonl(path: Path) -> list[dict[str, Any]]:
    return [json.loads(line) for line in path.open(encoding="utf-8") if line.strip()]


def teacher_forced_messages(target: dict[str, Any], max_history_chars: int) -> tuple[list[dict[str, str]], bool]:
    pairs = [(str(t.get("patient", "")), str(t.get("doctor", ""))) for t in target.get("history") or []]
    current = str(target["current_patient"])
    used = len(current)
    kept_reversed: list[tuple[str, str]] = []
    for patient, doctor in reversed(pairs):
        size = len(patient) + len(doctor)
        if used + size > max_history_chars:
            break
        kept_reversed.append((patient, doctor))
        used += size
    kept = list(reversed(kept_reversed))
    messages: list[dict[str, str]] = [{"role": "system", "content": SYSTEM_PROMPT}]
    for patient, doctor in kept:
        messages.extend([{"role": "user", "content": patient}, {"role": "assistant", "content": doctor}])
    messages.append({"role": "user", "content": current})
    return messages, len(kept) != len(pairs)


def api_call(config: dict[str, Any], messages: list[dict[str, str]], timeout: int, retries: int) -> dict[str, Any]:
    body: dict[str, Any] = {
        "model": config["model"],
        "messages": messages,
        "temperature": 0,
        "max_tokens": 512,
    }
    body.update(config.get("extra_body") or {})
    encoded = json.dumps(body, ensure_ascii=False).encode("utf-8")
    last_error: Exception | None = None
    for attempt in range(retries + 1):
        started = time.perf_counter()
        try:
            request = urllib.request.Request(
                config["base_url"].rstrip("/") + "/chat/completions",
                data=encoded,
                headers={"Content-Type": "application/json", "Authorization": "Bearer EMPTY"},
            )
            with urllib.request.urlopen(request, timeout=timeout) as response:
                payload = json.loads(response.read().decode("utf-8"))
            message = payload["choices"][0]["message"]
            text = str(message.get("content") or "").strip()
            return {
                "ok": bool(text),
                "text": text,
                "finish_reason": payload["choices"][0].get("finish_reason"),
                "latency_seconds": round(time.perf_counter() - started, 6),
                "usage": payload.get("usage"),
                "response_model": payload.get("model"),
                "attempts": attempt + 1,
            }
        except (OSError, ValueError, KeyError, urllib.error.HTTPError) as exc:
            last_error = exc
            if attempt < retries:
                time.sleep(2**attempt)
    return {"ok": False, "text": "", "error": f"{type(last_error).__name__}: {last_error}", "attempts": retries + 1}


def run_one(target: dict[str, Any], model_name: str, config: dict[str, Any], max_history_chars: int, timeout: int, retries: int) -> dict[str, Any]:
    messages, truncated = teacher_forced_messages(target, max_history_chars)
    call = api_call(config, messages, timeout, retries)
    text = call.get("text", "")
    return {
        "protocol": PROTOCOL,
        "model_name": model_name,
        "request_model": config["model"],
        "target_id": target["target_id"],
        "dataset": target["dataset"],
        "case_id": target["case_id"],
        "record_id": target["record_id"],
        "turn_index": target["turn_index"],
        "history_truncated": truncated,
        "system_prompt_sha256": hashlib.sha256(SYSTEM_PROMPT.encode("utf-8")).hexdigest(),
        "candidate_response": text,
        "response_chars": len(text),
        "generation_call": call,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--targets", type=Path, required=True)
    parser.add_argument("--models-config", type=Path, required=True)
    parser.add_argument("--model", required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--workers", type=int, default=1)
    parser.add_argument("--max-history-chars", type=int, default=12000)
    parser.add_argument("--timeout", type=int, default=300)
    parser.add_argument("--retries", type=int, default=2)
    args = parser.parse_args()
    config = json.loads(args.models_config.read_text(encoding="utf-8"))[args.model]
    targets = read_jsonl(args.targets)
    model_dir = args.output_dir / args.model
    model_dir.mkdir(parents=True, exist_ok=True)
    path = model_dir / "predictions.jsonl"
    existing = {row["target_id"]: row for row in read_jsonl(path)} if path.exists() else {}
    completed = {tid for tid, row in existing.items() if row.get("generation_call", {}).get("ok") and row.get("candidate_response")}
    pending = [target for target in targets if target["target_id"] not in completed]
    print(json.dumps({"model": args.model, "selected": len(targets), "completed": len(completed), "pending": len(pending)}, ensure_ascii=False), flush=True)
    successes = 0
    with path.open("a", encoding="utf-8") as output, ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {
            pool.submit(run_one, target, args.model, config, args.max_history_chars, args.timeout, args.retries): target["target_id"]
            for target in pending
        }
        for index, future in enumerate(as_completed(futures), 1):
            result = future.result()
            successes += int(result["generation_call"].get("ok", False))
            output.write(json.dumps(result, ensure_ascii=False) + "\n")
            output.flush()
            if index % 20 == 0 or index == len(pending):
                print(json.dumps({"model": args.model, "progress": f"{index}/{len(pending)}", "successful_this_run": successes}, ensure_ascii=False), flush=True)
    latest = {row["target_id"]: row for row in read_jsonl(path)}
    selected = [latest[t["target_id"]] for t in targets if t["target_id"] in latest]
    summary = {
        "protocol": PROTOCOL,
        "model_name": args.model,
        "request_model": config["model"],
        "records": len(selected),
        "successes": sum(bool(row.get("generation_call", {}).get("ok")) for row in selected),
        "failure_rate": round(sum(not row.get("generation_call", {}).get("ok") for row in selected) / len(selected), 6) if selected else None,
        "mean_response_chars": round(sum(row.get("response_chars", 0) for row in selected) / len(selected), 3) if selected else None,
        "history_truncation_rate": round(sum(bool(row["history_truncated"]) for row in selected) / len(selected), 6) if selected else None,
    }
    (model_dir / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2), flush=True)


if __name__ == "__main__":
    main()


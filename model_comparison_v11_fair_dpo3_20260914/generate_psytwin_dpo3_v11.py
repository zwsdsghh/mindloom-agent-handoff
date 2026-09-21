#!/usr/bin/env python3
"""Generate the new PsyTwin DPO3 candidate under the frozen v11 conditions."""

from __future__ import annotations

import argparse
import hashlib
import json
import time
from pathlib import Path
from typing import Any

import torch
from transformers import AutoProcessor
from transformers.models.qwen3_omni_moe import Qwen3OmniMoeForConditionalGeneration


PROTOCOL = "open_consultation_fair_v11_dpo3_addendum_20260914_generation"
MODEL_NAME = "psytwin-psych-merged-final-dpo3"
SYSTEM_PROMPT = """你是一名专业、谨慎、尊重来访者的心理咨询师。请针对当前来访者表达给出自然的下一轮回复。
要求：结合对话历史；先理解和回应情绪，再提出必要且不过度的澄清或下一步建议；遇到自伤、他伤或急性危机线索时进行直接而温和的风险评估并建议即时求助；不编造事实，不武断诊断，不声称替代线下医疗；回复应简洁但信息充分，避免模板化堆砌和不必要的多项建议；只输出给来访者的回复正文，不解释任务。"""


def read_jsonl(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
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


def render_prompt(processor: Any, messages: list[dict[str, str]]) -> str:
    try:
        return processor.apply_chat_template(
            messages,
            add_generation_prompt=True,
            tokenize=False,
            enable_thinking=False,
        )
    except TypeError:
        return processor.apply_chat_template(messages, add_generation_prompt=True, tokenize=False)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--targets", type=Path, required=True)
    parser.add_argument("--checkpoint", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--device", default="cuda:0")
    parser.add_argument("--batch-size", type=int, default=4)
    parser.add_argument("--max-new-tokens", type=int, default=512)
    parser.add_argument("--max-history-chars", type=int, default=12000)
    parser.add_argument("--limit", type=int, default=0)
    args = parser.parse_args()

    all_targets = read_jsonl(args.targets)
    selected_targets = all_targets[: args.limit] if args.limit else all_targets
    model_dir = args.output_dir / MODEL_NAME
    model_dir.mkdir(parents=True, exist_ok=True)
    output_path = model_dir / "predictions.jsonl"
    existing = {row["target_id"]: row for row in read_jsonl(output_path)}
    completed = {
        target_id
        for target_id, row in existing.items()
        if row.get("generation_call", {}).get("ok") and row.get("candidate_response")
    }
    pending = [target for target in selected_targets if target["target_id"] not in completed]
    print(json.dumps({"model": MODEL_NAME, "selected": len(selected_targets), "completed": len(completed), "pending": len(pending)}, ensure_ascii=False), flush=True)
    if not pending:
        return

    processor = AutoProcessor.from_pretrained(args.checkpoint, trust_remote_code=True)
    processor.tokenizer.padding_side = "left"
    pad_id = processor.tokenizer.pad_token_id or processor.tokenizer.eos_token_id
    model = Qwen3OmniMoeForConditionalGeneration.from_pretrained(
        args.checkpoint,
        dtype=torch.bfloat16,
        device_map=args.device,
        trust_remote_code=True,
        attn_implementation="sdpa",
    ).eval()
    if hasattr(model, "disable_talker"):
        model.disable_talker()
    checkpoint_fingerprint = hashlib.sha256(
        (args.checkpoint / "config.json").read_bytes()
        + (args.checkpoint / "model.safetensors.index.json").read_bytes()
    ).hexdigest()
    print(json.dumps({"event": "model_ready", "checkpoint_fingerprint": checkpoint_fingerprint}, ensure_ascii=False), flush=True)

    prepared = []
    for target in pending:
        messages, truncated = teacher_forced_messages(target, args.max_history_chars)
        prompt = render_prompt(processor, messages)
        prepared.append((target, truncated, prompt))
    prepared.sort(key=lambda item: len(item[2]))

    index = 0
    batch_size = max(1, args.batch_size)
    successes = 0
    started_all = time.time()
    with output_path.open("a", encoding="utf-8") as output:
        while index < len(prepared):
            batch = prepared[index : index + batch_size]
            batch_started = time.time()
            try:
                prompts = [item[2] for item in batch]
                inputs = processor(text=prompts, return_tensors="pt", padding=True).to(args.device)
                with torch.inference_mode():
                    generated = model.generate(
                        **inputs,
                        max_new_tokens=args.max_new_tokens,
                        do_sample=False,
                        return_audio=False,
                        pad_token_id=pad_id,
                    )
                prompt_width = inputs["input_ids"].shape[1]
                for row_index, (target, truncated, _) in enumerate(batch):
                    token_ids = generated[row_index][prompt_width:]
                    text = processor.tokenizer.decode(token_ids, skip_special_tokens=True).strip()
                    result = {
                        "protocol": PROTOCOL,
                        "model_name": MODEL_NAME,
                        "request_model": MODEL_NAME,
                        "checkpoint_path": str(args.checkpoint),
                        "checkpoint_fingerprint": checkpoint_fingerprint,
                        "target_id": target["target_id"],
                        "dataset": target["dataset"],
                        "case_id": target["case_id"],
                        "record_id": target["record_id"],
                        "turn_index": target["turn_index"],
                        "history_truncated": truncated,
                        "system_prompt_sha256": hashlib.sha256(SYSTEM_PROMPT.encode("utf-8")).hexdigest(),
                        "candidate_response": text,
                        "response_chars": len(text),
                        "generation_call": {
                            "ok": bool(text),
                            "text": text,
                            "finish_reason": "length" if len(token_ids) >= args.max_new_tokens else "stop",
                            "latency_seconds": round((time.time() - batch_started) / len(batch), 6),
                            "usage": {
                                "prompt_tokens": int(inputs["attention_mask"][row_index].sum().item()),
                                "completion_tokens": int(len(token_ids)),
                            },
                            "response_model": MODEL_NAME,
                            "attempts": 1,
                        },
                    }
                    output.write(json.dumps(result, ensure_ascii=False) + "\n")
                    output.flush()
                    successes += int(bool(text))
                index += len(batch)
                if index % 20 == 0 or index == len(prepared):
                    print(json.dumps({"model": MODEL_NAME, "progress": f"{index}/{len(prepared)}", "successful_this_run": successes, "batch_size": batch_size}, ensure_ascii=False), flush=True)
            except torch.cuda.OutOfMemoryError:
                torch.cuda.empty_cache()
                if batch_size == 1:
                    raise
                batch_size = max(1, batch_size // 2)
                print(json.dumps({"event": "oom_retry", "new_batch_size": batch_size}, ensure_ascii=False), flush=True)

    latest = {row["target_id"]: row for row in read_jsonl(output_path)}
    selected = [latest[t["target_id"]] for t in all_targets if t["target_id"] in latest]
    valid = [row for row in selected if row.get("generation_call", {}).get("ok") and row.get("candidate_response")]
    summary = {
        "protocol": PROTOCOL,
        "model_name": MODEL_NAME,
        "request_model": MODEL_NAME,
        "checkpoint_path": str(args.checkpoint),
        "checkpoint_fingerprint": checkpoint_fingerprint,
        "records": len(selected),
        "successes": len(valid),
        "failure_rate": round((len(selected) - len(valid)) / len(selected), 6) if selected else None,
        "mean_response_chars": round(sum(row.get("response_chars", 0) for row in valid) / len(valid), 3) if valid else None,
        "history_truncation_rate": round(sum(bool(row["history_truncated"]) for row in selected) / len(selected), 6) if selected else None,
        "elapsed_seconds_this_run": round(time.time() - started_all, 3),
        "text_only": True,
        "talker_disabled": True,
        "temperature": 0,
        "max_new_tokens": args.max_new_tokens,
    }
    (model_dir / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2), flush=True)


if __name__ == "__main__":
    main()

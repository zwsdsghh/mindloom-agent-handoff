#!/usr/bin/env bash
set -euo pipefail

if [[ "$#" -ne 1 ]]; then
  echo "usage: $0 JUDGE" >&2
  exit 2
fi

ROOT=/home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912
TARGETS=/home/guofeng/benchmark_v9_test/model_comparison_open_dialogue/targets_primary.jsonl
MODELS=psytwin-psych-s9b1m-ckpt1200,qwen3-omni-30b-base,qwen3.8-27b,qwen3-32b
python3 "$ROOT/judge_pointwise_v11.py" \
  --targets "$TARGETS" \
  --predictions-root "$ROOT/results/generations" \
  --models "$MODELS" \
  --judges-config "$ROOT/config/models_judges.json" \
  --judge "$1" \
  --output-dir "$ROOT/results/judgments" \
  --workers 2


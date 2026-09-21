#!/usr/bin/env bash
set -euo pipefail

if [[ "$#" -ne 1 ]]; then
  echo "usage: $0 MODEL" >&2
  exit 2
fi

ROOT=/home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912
TARGETS=/home/guofeng/benchmark_v9_test/model_comparison_open_dialogue/targets_primary.jsonl
python3 "$ROOT/generate_candidates_v11.py" \
  --targets "$TARGETS" \
  --models-config "$ROOT/config/models_candidates.json" \
  --model "$1" \
  --output-dir "$ROOT/results/generations" \
  --workers 1


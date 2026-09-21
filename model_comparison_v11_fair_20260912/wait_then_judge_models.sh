#!/usr/bin/env bash
set -euo pipefail

if [[ "$#" -ne 3 ]]; then
  echo "usage: $0 JUDGE MODELS MODELS_URL" >&2
  exit 2
fi

JUDGE=$1
MODELS=$2
MODELS_URL=$3
ROOT=/home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912
TARGETS=/home/guofeng/benchmark_v9_test/model_comparison_open_dialogue/targets_primary.jsonl

until curl -fsS --max-time 10 "$MODELS_URL" >/dev/null; do
  sleep 30
done

exec python3 "$ROOT/judge_pointwise_v11.py" \
  --targets "$TARGETS" \
  --predictions-root "$ROOT/results/generations" \
  --models "$MODELS" \
  --judges-config "$ROOT/config/models_judges.json" \
  --judge "$JUDGE" \
  --output-dir "$ROOT/results/judgments" \
  --workers 2

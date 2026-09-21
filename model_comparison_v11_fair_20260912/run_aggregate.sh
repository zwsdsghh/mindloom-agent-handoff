#!/usr/bin/env bash
set -euo pipefail

ROOT=/home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912
TARGETS=/home/guofeng/benchmark_v9_test/model_comparison_open_dialogue/targets_primary.jsonl
python3 "$ROOT/aggregate_v11.py" \
  --protocol "$ROOT/protocol_v11.json" \
  --targets "$TARGETS" \
  --predictions-root "$ROOT/results/generations" \
  --judgments-root "$ROOT/results/judgments" \
  --output-dir "$ROOT/results/final" \
  --bootstrap-replicates 10000 \
  --allow-partial
python3 "$ROOT/audit_v11.py" \
  --protocol "$ROOT/protocol_v11.json" \
  --targets "$TARGETS" \
  --predictions-root "$ROOT/results/generations" \
  --judgments-root "$ROOT/results/judgments" \
  --final-dir "$ROOT/results/final" \
  --allow-partial

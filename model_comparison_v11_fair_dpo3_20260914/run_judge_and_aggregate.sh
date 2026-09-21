#!/usr/bin/env bash
set -euo pipefail

ROOT=/home/liujiaxiang/benchmark_v11_dpo3_20260914
MODEL=psytwin-psych-merged-final-dpo3

for judge in judge_gpt_oss_20b judge_deepseek_r1_llama_8b; do
  python3 "$ROOT/judge_pointwise_v11.py" \
    --targets "$ROOT/targets_primary.jsonl" \
    --predictions-root "$ROOT/results/generations" \
    --models "$MODEL" \
    --judges-config "$ROOT/config/models_judges.json" \
    --judge "$judge" \
    --output-dir "$ROOT/results/judgments" \
    --workers 2
done

python3 "$ROOT/aggregate_v11.py" \
  --protocol "$ROOT/protocol_v11_dpo3_20260914.json" \
  --targets "$ROOT/targets_primary.jsonl" \
  --predictions-root "$ROOT/results/generations" \
  --judgments-root "$ROOT/results/judgments" \
  --output-dir "$ROOT/results/final" \
  --bootstrap-replicates 10000

python3 "$ROOT/audit_v11.py" \
  --protocol "$ROOT/protocol_v11_dpo3_20260914.json" \
  --targets "$ROOT/targets_primary.jsonl" \
  --predictions-root "$ROOT/results/generations" \
  --judgments-root "$ROOT/results/judgments" \
  --final-dir "$ROOT/results/final"

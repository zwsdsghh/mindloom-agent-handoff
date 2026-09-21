#!/usr/bin/env bash
set -euo pipefail

if [[ "$#" -ne 2 ]]; then
  echo "usage: $0 MODEL MODELS_URL" >&2
  exit 2
fi

MODEL=$1
MODELS_URL=$2
ROOT=/home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912

until curl -fsS --max-time 10 "$MODELS_URL" >/dev/null; do
  sleep 30
done

exec "$ROOT/run_generation_model.sh" "$MODEL"
